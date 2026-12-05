pipeline {
    agent {
        kubernetes {
            yamlFile '.jenkins/ci-agent.yaml'
        }
    }

    triggers {
        // Poll SCM every 5 minutes for new commits
        pollSCM('H/5 * * * *')
    }

    environment {
        BACKEND_IMAGE = 'banking-api'
        FRONTEND_IMAGE = 'banking-web'
    }

    stages {
        stage('CI') {
            parallel {
                stage('Backend') {
                    when {
                        anyOf {
                            changeset 'Backend/**'
                            expression { currentBuild.number == 1 }
                        }
                    }
                    stages {
                        stage('Backend: Restore & Build') {
                            steps {
                                container('dotnet') {
                                    echo "=== Restoring and Building Backend (.NET 10) ==="
                                    sh 'dotnet restore Backend/BankingApi.sln'
                                    sh 'dotnet build Backend/BankingApi.sln --no-restore -c Release /p:TreatWarningsAsErrors=true'
                                }
                            }
                        }

                        stage('Backend: Run Tests') {
                            steps {
                                container('dotnet') {
                                    echo "=== Running Integration & Unit Tests ==="
                                    sh '''
                                    echo "Waiting for Docker daemon to become ready..."
                                    timeout 45 bash -c 'until (echo > /dev/tcp/localhost/2375) 2>/dev/null; do sleep 1; done'
                                    dotnet test Backend/BankingApi.sln --no-build -c Release --nologo -v quiet --logger "console;verbosity=minimal"
                                    '''
                                }
                            }
                        }

                        stage('Backend: Docker Build & Push') {
                            steps {
                                container('docker') {
                                    echo "=== Building and Pushing Backend Image to Docker Hub ==="
                                    sh '''
                                    export DOCKER_CONFIG=/tmp/.docker-backend
                                    until docker info >/dev/null 2>&1; do sleep 1; done
                                    echo "$DOCKER_PASS" | docker login -u "$DOCKER_USERNAME" --password-stdin
                                    docker build \
                                        -t "${DOCKER_USERNAME}/${BACKEND_IMAGE}:${BUILD_NUMBER}" \
                                        -t "${DOCKER_USERNAME}/${BACKEND_IMAGE}:latest" \
                                        -f Backend/Dockerfile Backend
                                    docker push "${DOCKER_USERNAME}/${BACKEND_IMAGE}:${BUILD_NUMBER}"
                                    docker push "${DOCKER_USERNAME}/${BACKEND_IMAGE}:latest"
                                    '''
                                }
                            }
                        }
                    }
                }

                stage('Frontend') {
                    when {
                        anyOf {
                            changeset 'Frontend/**'
                            expression { currentBuild.number == 1 }
                        }
                    }
                    stages {
                        stage('Frontend: Install, Typecheck & Build') {
                            steps {
                                container('node') {
                                    echo "=== Installing, Typechecking and Building Frontend ==="
                                    sh '''
                                    cd Frontend
                                    npm ci
                                    npm run typecheck
                                    npm run build
                                    '''
                                }
                            }
                        }

                        stage('Frontend: Docker Build & Push') {
                            steps {
                                container('docker') {
                                    echo "=== Building and Pushing Frontend Image to Docker Hub ==="
                                    sh '''
                                    export DOCKER_CONFIG=/tmp/.docker-frontend
                                    until docker info >/dev/null 2>&1; do sleep 1; done
                                    echo "$DOCKER_PASS" | docker login -u "$DOCKER_USERNAME" --password-stdin
                                    docker build \
                                        -t "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:${BUILD_NUMBER}" \
                                        -t "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:latest" \
                                        -f Frontend/Dockerfile Frontend
                                    docker push "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:${BUILD_NUMBER}"
                                    docker push "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:latest"
                                    '''
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    post {
        success {
            echo "CI Pipeline completed successfully! Build #${BUILD_NUMBER}"
        }
        failure {
            echo "CI Pipeline failed. Check the stage logs above."
        }
    }
}
