SHELL := /bin/bash

.PHONY: lint test-fast test build-image up down setup jenkins argocd grafana tunnels tunnels-stop ssh-controller status tf-init tf-plan tf-apply tf-destroy deploy pb

lint:
	dotnet build Backend/BankingApi.sln --nologo -v quiet -clp:ErrorsOnly /p:TreatWarningsAsErrors=true

test-fast:
	dotnet test Backend/BankingApi.sln --nologo -v quiet -clp:ErrorsOnly --logger "console;verbosity=minimal"

test: lint
	dotnet test Backend/BankingApi.sln --no-build --nologo -v quiet --logger "console;verbosity=minimal"

build-image:
	docker build -t banking-api:local .

up:
	docker compose up -d --build

down:
	docker compose down -v
setup:
	chmod 400 terraform/labsuser.pem

# Cluster access: SSH tunnel via bastion -> kubectl port-forward on controller
jenkins:
	./access.sh jenkins

argocd:
	./access.sh argocd

grafana:
	./access.sh grafana

tunnels:
	./access.sh all

tunnels-stop:
	./access.sh stop

ssh-controller:
	./access.sh ssh

status:
	./access.sh status

# Terraform (AWS creds come from .env via sandbox.sh; apply also writes ansible/inventory.ini)
tf-init:
	cd terraform && terraform init

tf-plan:
	. ./sandbox.sh && cd terraform && terraform plan

tf-apply:
	. ./sandbox.sh && cd terraform && terraform apply

tf-destroy:
	. ./sandbox.sh && cd terraform && terraform destroy

# Ansible
deploy:                       # full stack in order (site.yaml)
	cd ansible && ansible-playbook site.yaml

pb:                           # any playbook: make pb PB=deploy-loki.yml
	cd ansible && ansible-playbook $(or $(PB),site.yaml)

