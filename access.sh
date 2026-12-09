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

# tool|local_port|namespace|service|service_port|url
TOOLS=(
  "jenkins|8080|jenkins|jenkins|8080|http://localhost:8080"
  "argocd|8081|argocd|argocd-server|443|https://localhost:8081"
  "grafana|3000|monitoring|prometheus-grafana|80|http://localhost:3000"
)

tf()      { terraform -chdir=terraform output -raw "$1"; }
bastion() { tf bastion_public_ip; }
ctrl()    { tf controller_private_ip; }

ssh_ctrl() {  # run a command on the controller through the bastion
  ssh -i "$PEM" -o StrictHostKeyChecking=no -o IdentitiesOnly=yes \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes ec2-user@$(bastion)" \
      "ec2-user@$(ctrl)" "$@"
}

port_busy() { ss -ltnH "sport = :$1" 2>/dev/null | grep -q .; }

cleanup_tool() {  # $1 = namespace
  # kill the local ssh process (its argv contains the remote kubectl command)
  pkill -f "kubectl port-forward -n $1 " 2>/dev/null || true
  # kill any stale kubectl port-forward still bound on the controller
  ssh_ctrl "pkill -f 'kubectl port-forward -n $1 ' 2>/dev/null || true" </dev/null || true
  sleep 1
}

start_tool() {  # $1 = tool name, $2 = bg|fg
  local line tool lport ns svc sport url
  line=$(printf '%s\n' "${TOOLS[@]}" | grep "^$1|")
  [[ -n "$line" ]] || { echo "unknown tool: $1 (use: jenkins argocd grafana all stop status ssh)"; exit 1; }
  IFS='|' read -r tool lport ns svc sport url <<< "$line"

  cleanup_tool "$ns"

  if port_busy "$lport"; then
    echo "ERROR: local port $lport is still in use by something else." >&2
    echo "Run './access.sh stop' or free the port manually." >&2
    exit 1
  fi

  local remote="KUBECONFIG=/etc/rancher/k3s/k3s.yaml kubectl port-forward -n $ns svc/$svc ${lport}:${sport}"
  if [[ "$2" == "bg" ]]; then
    nohup ssh -L "${lport}:localhost:${lport}" \
      -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o IdentitiesOnly=yes \
      -o StrictHostKeyChecking=no \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes ec2-user@$(bastion)" \
      "ec2-user@$(ctrl)" "$remote" >"/tmp/access-${tool}.log" 2>&1 &
    disown
    sleep 2
    if port_busy "$lport"; then
      echo "$tool: UP  ->  $url   (log: /tmp/access-${tool}.log)"
    else
      echo "$tool: FAILED to start, see /tmp/access-${tool}.log" >&2
    fi
  else
    echo "$tool: forwarding $url  (Ctrl+C to close)"
    exec ssh -L "${lport}:localhost:${lport}" \
      -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o IdentitiesOnly=yes \
      -o StrictHostKeyChecking=no \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes ec2-user@$(bastion)" \
      "ec2-user@$(ctrl)" "$remote"
  fi
}

case "${1:-}" in
  jenkins|argocd|grafana) start_tool "$1" fg ;;
  all)
    for t in jenkins argocd grafana; do start_tool "$t" bg; done
    echo "All tunnels up. Logs in /tmp/access-*.log — close with: ./access.sh stop"
    ;;
  stop)
    for t in jenkins argocd grafana; do
      ns=$(printf '%s\n' "${TOOLS[@]}" | grep "^$t|" | cut -d'|' -f3)
      pkill -f "kubectl port-forward -n $ns " 2>/dev/null || true
    done
    ssh_ctrl 'pkill -f "kubectl port-forward" 2>/dev/null || true' </dev/null || true
    echo "All tunnels closed."
    ;;
  status)
    ss -ltnH 'sport = :8080 or sport = :8081 or sport = :3000' | awk '{print $4}' | sort -u
    ;;
  ssh)
    exec ssh -t -i "$PEM" -o StrictHostKeyChecking=no -o IdentitiesOnly=yes \
      -o "ProxyCommand=ssh -W %h:%p -i $PEM -o StrictHostKeyChecking=no -o IdentitiesOnly=yes ec2-user@$(bastion)" \
      "ec2-user@$(ctrl)"
    ;;
  *) sed -n '2,10p' "$0"; exit 1 ;;
esac
