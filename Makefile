.PHONY: lint test-fast test build-image up down setup jenkins argocd grafana tunnels tunnels-stop ssh-controller status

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

