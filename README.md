# Banking System: Infrastructure & CI/CD

K3s cluster on AWS (1 controller + 2 workers), built with Terraform and configured with Ansible.
Jenkins, Argo CD and Prometheus/Grafana are installed with Helm.

## Run order (every sandbox session)

The AWS Academy sandbox is wiped each session, so repeat steps 2 to 4 every time.

```bash
# 1. First time only: create your secrets file and fill in the values
cp .env.example .env

# 2. Every session: load secrets + fresh AWS credentials
source sandbox.sh

# 3. Create the infrastructure (also writes ansible/inventory.ini)
cd terraform && terraform init && terraform apply

# 4. Install and configure everything
cd ../ansible && ansible-playbook site.yaml
```

## Secrets

All secrets live in `.env` (git-ignored). `.env.example` lists the keys.
Ansible reads them through `ansible/group_vars/all/secrets.yml`. `preflight.yaml` stops the run if one is missing.
Terraform never sees any secret.

## Accessing the tools

The tools are not exposed to the internet. Open an SSH tunnel through the bastion to the controller and port-forward from there
(run from the repo root; optionally run `ssh-add terraform/labsuser.pem` if you prefer `-J`).

| Tool | Command (run on your machine, keep it open) | Open |
|---|---|---|
| Jenkins | `ssh -i terraform/labsuser.pem -o ProxyCommand="ssh -W %h:%p -i terraform/labsuser.pem -o StrictHostKeyChecking=no ec2-user@$(terraform -chdir=terraform output -raw bastion_public_ip)" -L 8080:localhost:8080 ec2-user@$(terraform -chdir=terraform output -raw controller_private_ip) 'KUBECONFIG=/etc/rancher/k3s/k3s.yaml kubectl port-forward -n jenkins svc/jenkins 8080:8080'` | http://localhost:8080 (user `admin`, password = `JENKINS_ADMIN_PASSWORD` from `.env`) |
| Argo CD | `ssh -i terraform/labsuser.pem -o ProxyCommand="ssh -W %h:%p -i terraform/labsuser.pem -o StrictHostKeyChecking=no ec2-user@$(terraform -chdir=terraform output -raw bastion_public_ip)" -L 8081:localhost:8081 ec2-user@$(terraform -chdir=terraform output -raw controller_private_ip) 'KUBECONFIG=/etc/rancher/k3s/k3s.yaml kubectl port-forward -n argocd svc/argocd-server 8081:443'` | https://localhost:8081 (user `admin`, password = `ARGOCD_ADMIN_PASSWORD` from `.env`) |
| Grafana | `ssh -i terraform/labsuser.pem -o ProxyCommand="ssh -W %h:%p -i terraform/labsuser.pem -o StrictHostKeyChecking=no ec2-user@$(terraform -chdir=terraform output -raw bastion_public_ip)" -L 3000:localhost:3000 ec2-user@$(terraform -chdir=terraform output -raw controller_private_ip) 'KUBECONFIG=/etc/rancher/k3s/k3s.yaml kubectl port-forward -n monitoring svc/prometheus-grafana 3000:80'` | http://localhost:3000 (`GRAFANA_USER` / `GRAFANA_PASSWORD` from `.env`) |

## Layout

```
.env / .env.example     secrets (real / template)
sandbox.sh              loads .env (use `source`)
terraform/              infrastructure only; writes ansible/inventory.ini
ansible/site.yaml       runs everything in order
ansible/group_vars/     non-secret values (vars.yml) and env-to-variable mapping (secrets.yml)
```
