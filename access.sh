#!/usr/bin/env bash
# Port-forward helper for Jenkins / Argo CD / Grafana through the bastion.
# Safe to re-run: it kills stale forwards (local ssh + remote kubectl) first.
#
#   ./access.sh jenkins|argocd|grafana   foreground tunnel (Ctrl+C to close)
#   ./access.sh all                      all three in background
#   ./access.sh stop                     close everything
#   ./access.sh status                   show what's listening
#   ./access.sh ssh                      plain SSH shell on the controller
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

PEM="terraform/labsuser.pem"
KUBECONFIG="/etc/rancher/k3s/k3s.yaml"

# tool|local_port|namespace|service|service_port|url
TOOLS=(
  "jenkins|8080|jenkins|jenkins|8080|http://localhost:8080"
  "argocd|8081|argocd|argocd-server|443|https://localhost:8081"
  "grafana|3000|monitoring|prometheus-grafana|80|http://localhost:3000"
)

die() { echo "ERROR: $*" >&2; exit 1; }

tf()      { terraform -chdir=terraform output -raw "$1" 2>/dev/null; }
bastion() { tf bastion_public_ip; }
ctrl()    { tf controller_private_ip; }

SSH_OPTS="-o StrictHostKeyChecking=no -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes"

bastion_ssh() { ssh -i "$PEM" $SSH_OPTS "ec2-user@$BASTION_IP" "$@"; }
ctrl_ssh() {
  ssh -i "$PEM" $SSH_OPTS \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes -o BatchMode=yes ec2-user@$BASTION_IP" \
      "ec2-user@$CTRL_IP" "$@"
}

port_busy() { ss -ltnH "sport = :$1" 2>/dev/null | grep -q .; }

lookup() { printf '%s\n' "${TOOLS[@]}" | grep "^$1|" | head -1; }

# --- preflight ---------------------------------------------------------------
preflight() {
  [[ -f "$PEM" ]] || die "missing $PEM (run: make setup)"

  BASTION_IP=$(bastion); CTRL_IP=$(ctrl)
  [[ -n "$BASTION_IP" && -n "$CTRL_IP" ]] || die "terraform outputs empty - run 'make tf-apply' first"

  if ! bastion_ssh true 2>/tmp/access-bastion.err; then
    die "SSH to BASTION ($BASTION_IP) failed - check key/connectivity. Last error: $(tail -1 /tmp/access-bastion.err)"
  fi

  if ! ctrl_ssh true 2>/tmp/access-ctrl.err; then
    if grep -qi 'permission denied' /tmp/access-ctrl.err; then
      die "SSH to CONTROLLER ($CTRL_IP) via bastion ($BASTION_IP) failed: Permission denied - key '$PEM' not authorized on controller"
    fi
    die "SSH to CONTROLLER ($CTRL_IP) via bastion ($BASTION_IP) failed: $(tail -1 /tmp/access-ctrl.err)"
  fi
}

# --- cleanup -----------------------------------------------------------------
# kill whatever owns the controller-side listener on $2 (remote kubectl argv is
# unreliable, so we match by bound port instead of process name)
kill_remote_port() {  # $1 = port on controller localhost
  ctrl_ssh "pids=\$(ss -ltnpH 'sport = :$1' 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); [ -n \"\$pids\" ] && kill \$pids 2>/dev/null; true" \
    </dev/null >/dev/null 2>&1 || true
}

cleanup_tool() {  # $1 = namespace, $2 = controller-side port
  # kill the local ssh process (its argv contains the remote kubectl command)
  pkill -f "kubectl port-forward.*-n $1 " 2>/dev/null || true
  # kill whatever is bound to the port on the controller (this tool only)
  kill_remote_port "$2"
  sleep 1
}

# --- per-tool start ----------------------------------------------------------
start_tool() {  # $1 = tool name, $2 = bg|fg
  local line tool lport ns svc sport url
  line=$(lookup "$1")
  [[ -n "$line" ]] || die "unknown tool: $1 (use: jenkins argocd grafana all stop status ssh)"
  IFS='|' read -r tool lport ns svc sport url <<< "$line"

  cleanup_tool "$ns" "$lport"

  if port_busy "$lport"; then
    die "local port $lport is still in use by something else - run './access.sh stop' or free it manually"
  fi

  # verify the k8s service exists before we bother forwarding
  if ! ctrl_ssh "KUBECONFIG=$KUBECONFIG kubectl get svc -n $ns $svc >/dev/null 2>&1" </dev/null >/dev/null 2>&1; then
    die "service $ns/$svc not found on the cluster - is it deployed? (make deploy / make pb PB=<playbook>)"
  fi

  local remote="KUBECONFIG=$KUBECONFIG kubectl port-forward --address 127.0.0.1 -n $ns svc/$svc ${lport}:${sport}"
  local log="/tmp/access-${tool}.log"

  if [[ "$2" == "bg" ]]; then
    : > "$log"
    ssh -i "$PEM" -L "${lport}:localhost:${lport}" $SSH_OPTS \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes -o BatchMode=yes ec2-user@$BASTION_IP" \
      "ec2-user@$CTRL_IP" "$remote" >"$log" 2>&1 &
    local pid=$!
    disown

    # wait until remote kubectl prints "Forwarding from ..." (proof it bound 127.0.0.1:$lport)
    local i
    for i in $(seq 1 20); do
      grep -q "Forwarding from 127.0.0.1:${lport}" "$log" 2>/dev/null && break
      kill -0 "$pid" 2>/dev/null || break
      sleep 1
    done

    if grep -q "Forwarding from 127.0.0.1:${lport}" "$log" && port_busy "$lport"; then
      echo "$tool: UP  ->  $url   (pid $pid, log: $log)"
    else
      kill "$pid" 2>/dev/null || true
      echo "$tool: FAILED to start - last log lines:" >&2
      tail -5 "$log" >&2
      return 1
    fi
  else
    echo "$tool: forwarding $url  (Ctrl+C to close)"
    exec ssh -i "$PEM" -L "${lport}:localhost:${lport}" $SSH_OPTS \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes -o BatchMode=yes ec2-user@$BASTION_IP" \
      "ec2-user@$CTRL_IP" "$remote"
  fi
}

# --- commands ----------------------------------------------------------------
case "${1:-}" in
  jenkins|argocd|grafana)
    preflight; start_tool "$1" fg ;;
  all)
    preflight
    rc=0
    for t in jenkins argocd grafana; do start_tool "$t" bg || rc=1; done
    echo "Done. Close everything with: ./access.sh stop"
    exit $rc ;;
  stop)
    # local cleanup always works; remote cleanup is best-effort, per-tool port
    BASTION_IP=$(bastion); CTRL_IP=$(ctrl)
    have_remote=0
    [[ -n "$BASTION_IP" && -n "$CTRL_IP" && -f "$PEM" ]] && have_remote=1
    for t in jenkins argocd grafana; do
      line=$(lookup "$t")
      ns=$(cut -d'|' -f3 <<< "$line"); lport=$(cut -d'|' -f2 <<< "$line")
      pkill -f "kubectl port-forward.*-n $ns " 2>/dev/null || true
      [[ $have_remote -eq 1 ]] && kill_remote_port "$lport"
    done
    echo "All tunnels closed."
    ;;
  status)
    echo "Local listeners:"
    ss -ltnH 'sport = :8080 or sport = :8081 or sport = :3000' | awk '{print "  "$4}' | sort -u
    echo "Local ssh forwards: $(pgrep -fc 'kubectl port-forward' || true)"
    if [[ -f "$PEM" ]] && BASTION_IP=$(bastion) && CTRL_IP=$(ctrl) && [[ -n "$BASTION_IP" && -n "$CTRL_IP" ]]; then
      n=$(ctrl_ssh "ss -ltnH 'sport = :8080 or sport = :8081 or sport = :3000' 2>/dev/null | wc -l" </dev/null 2>/dev/null | tail -1 || echo "?")
      echo "Remote port-forwards listening on controller ($CTRL_IP): $n"
    else
      echo "Remote check skipped (no pem or terraform outputs)."
    fi
    ;;
  ssh)
    preflight
    exec ssh -t -i "$PEM" $SSH_OPTS \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes -o BatchMode=yes ec2-user@$BASTION_IP" \
      "ec2-user@$CTRL_IP"
    ;;
  *) sed -n '2,10p' "$0"; exit 1 ;;
esac
