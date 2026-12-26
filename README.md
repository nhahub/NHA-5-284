![Banking System Infographic](./infrograph.png)

# Associated Repositories
https://github.com/MoTamer24/DEPI_Banking_CD
# Banking System: Infrastructure & CI/CD

K3s cluster on AWS (1 controller + 2 workers), built with Terraform and configured with Ansible.
Jenkins, Argo CD and Prometheus/Grafana are installed with Helm.

## Run order (every sandbox session)

The AWS Academy sandbox is wiped each session, so repeat steps 2 to 4 every time.

```bash
# 1. First time only: create your secrets file and fill in the values
cp .env.example .env

# 2. Every session: create the infrastructure (also writes ansible/inventory.ini)
make tf-apply        # wraps: source sandbox.sh + terraform apply

# 3. Install and configure everything
make deploy          # ansible-playbook site.yaml

# Optional: single playbooks via  make pb PB=deploy-loki.yml
#           terraform plan/destroy via make tf-plan / make tf-destroy
```

## Secrets

All secrets live in `.env` (git-ignored). `.env.example` lists the keys.
Ansible reads them through `ansible/group_vars/all/secrets.yml`. `preflight.yaml` stops the run if one is missing.
Terraform never sees any secret.

## Accessing the tools

The tools are not exposed to the internet. `access.sh` opens an SSH tunnel through the
bastion to the controller and runs `kubectl port-forward` there. It is safe to re-run —
stale forwards are cleaned up automatically.

| Tool    | Command               | Open                                                                                          |
|---------|-----------------------|-----------------------------------------------------------------------------------------------|
| Jenkins | `./access.sh jenkins` | http://localhost:8080 (user `admin`, password = `JENKINS_ADMIN_PASSWORD` from `.env`)          |
| Argo CD | `./access.sh argocd`  | https://localhost:8081 (user `admin`, password = `ARGOCD_ADMIN_PASSWORD` from `.env`, accept the self-signed cert warning) |
| Grafana | `./access.sh grafana` | http://localhost:3000 (`GRAFANA_USER` / `GRAFANA_PASSWORD` from `.env`)                        |

Other commands: `./access.sh all` (all three tunnels in the background),
`./access.sh stop` (close everything), `./access.sh status`, `./access.sh ssh` (shell on the controller).

Makefile shortcuts: `make jenkins`, `make argocd`, `make grafana`, `make tunnels`,
`make tunnels-stop`, `make ssh-controller`, `make status`.

## Layout

```
.env / .env.example     secrets (real / template)
sandbox.sh              loads .env (use `source`)
access.sh               port-forward tunnels to Jenkins / Argo CD / Grafana
terraform/              infrastructure only; writes ansible/inventory.ini
ansible/site.yaml       runs everything in order
ansible/group_vars/     non-secret values (vars.yml) and env-to-variable mapping (secrets.yml)
```
