pipeline {
    agent {
        kubernetes {
            yamlFile '.jenkins/ci-agent.yaml'
        }
    }

    triggers {
        // Poll SCM every 1 minute for new commits
        pollSCM('* * * * *')
    }

    environment {
        BACKEND_IMAGE = 'banking-api'
        FRONTEND_IMAGE = 'banking-web'
    }

    stages {
        stage('Security Scan') {
            steps {
                container('trivy') {
                    echo "=== Scanning workspace for vulnerabilities, misconfigurations and secrets (warn-only) ==="
                    sh 'trivy fs --scanners vuln,misconfig,secret --skip-dirs "Frontend/node_modules,.git" --skip-files .env --severity HIGH,CRITICAL --exit-code 0 .'
                }
            }
        }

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
                        // Every leaf stage is wrapped in catchError: a failure marks the
                        // stage and the overall build FAILED but does NOT abort the
                        // pipeline, so 'Update CD Repo' still runs for whichever image
                        // was successfully pushed. Each stage is gated on
                        // currentBuild.result so a failed step never reaches
                        // docker build/push.
                        stage('Backend: Restore & Build') {
                            when { expression { currentBuild.result != 'FAILURE' } }
                            steps {
                                catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                                    container('dotnet') {
                                        echo "=== Restoring and Building Backend (.NET 10) ==="
                                        sh 'dotnet restore Backend/BankingApi.sln'
                                        sh 'dotnet build Backend/BankingApi.sln --no-restore -c Release /p:TreatWarningsAsErrors=true'
                                    }
                                }
                            }
                        }

                        stage('Backend: Run Tests') {
                            when { expression { currentBuild.result != 'FAILURE' } }
                            steps {
                                catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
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
                        }

                        stage('Backend: Docker Build & Push') {
                            when { expression { currentBuild.result != 'FAILURE' } }
                            steps {
                                catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                                    container('docker') {
                                        echo "=== Building Backend Image ==="
                                        sh '''
                                        set -eu
                                        : "${DOCKER_USERNAME:?Missing DOCKER_USERNAME}"
                                        : "${BUILD_NUMBER:?Missing BUILD_NUMBER}"
                                        export DOCKER_CONFIG=/tmp/.docker-backend
                                        until docker info >/dev/null 2>&1; do sleep 1; done
                                        docker build \
                                            -t "${DOCKER_USERNAME}/${BACKEND_IMAGE}:${BUILD_NUMBER}" \
                                            -t "${DOCKER_USERNAME}/${BACKEND_IMAGE}:latest" \
                                            -f Backend/Dockerfile Backend
                                        '''
                                    }
                                    container('trivy') {
                                        echo "=== Scanning Backend Image for CRITICAL vulnerabilities ==="
                                        sh '''
                                        set -eu
                                        : "${DOCKER_USERNAME:?Missing DOCKER_USERNAME}"
                                        : "${BUILD_NUMBER:?Missing BUILD_NUMBER}"
                                        trivy image --severity CRITICAL --exit-code 1 "${DOCKER_USERNAME}/${BACKEND_IMAGE}:${BUILD_NUMBER}"
                                        '''
                                    }
                                    container('docker') {
                                        echo "=== Pushing Backend Image to Docker Hub ==="
                                        sh '''
                                        set -eu
                                        : "${DOCKER_USERNAME:?Missing DOCKER_USERNAME}"
                                        : "${DOCKER_PASS:?Missing DOCKER_PASS}"
                                        export DOCKER_CONFIG=/tmp/.docker-backend
                                        until docker info >/dev/null 2>&1; do sleep 1; done
                                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USERNAME" --password-stdin
                                        docker push "${DOCKER_USERNAME}/${BACKEND_IMAGE}:${BUILD_NUMBER}"
                                        docker push "${DOCKER_USERNAME}/${BACKEND_IMAGE}:latest"
                                        touch .ci-pushed-backend
                                        '''
                                    }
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
                            when { expression { currentBuild.result != 'FAILURE' } }
                            steps {
                                catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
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
                        }

                        stage('Frontend: Docker Build & Push') {
                            when { expression { currentBuild.result != 'FAILURE' } }
                            steps {
                                catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                                    container('docker') {
                                        echo "=== Building Frontend Image ==="
                                        sh '''
                                        set -eu
                                        : "${DOCKER_USERNAME:?Missing DOCKER_USERNAME}"
                                        : "${BUILD_NUMBER:?Missing BUILD_NUMBER}"
                                        export DOCKER_CONFIG=/tmp/.docker-frontend
                                        until docker info >/dev/null 2>&1; do sleep 1; done
                                        docker build \
                                            -t "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:${BUILD_NUMBER}" \
                                            -t "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:latest" \
                                            -f Frontend/Dockerfile Frontend
                                        '''
                                    }
                                    container('trivy') {
                                        echo "=== Scanning Frontend Image for CRITICAL vulnerabilities ==="
                                        sh '''
                                        set -eu
                                        : "${DOCKER_USERNAME:?Missing DOCKER_USERNAME}"
                                        : "${BUILD_NUMBER:?Missing BUILD_NUMBER}"
                                        trivy image --severity CRITICAL --exit-code 1 "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:${BUILD_NUMBER}"
                                        '''
                                    }
                                    container('docker') {
                                        echo "=== Pushing Frontend Image to Docker Hub ==="
                                        sh '''
                                        set -eu
                                        : "${DOCKER_USERNAME:?Missing DOCKER_USERNAME}"
                                        : "${DOCKER_PASS:?Missing DOCKER_PASS}"
                                        export DOCKER_CONFIG=/tmp/.docker-frontend
                                        until docker info >/dev/null 2>&1; do sleep 1; done
                                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USERNAME" --password-stdin
                                        docker push "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:${BUILD_NUMBER}"
                                        docker push "${DOCKER_USERNAME}/${FRONTEND_IMAGE}:latest"
                                        touch .ci-pushed-frontend
                                        '''
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        stage('Update CD Repo') {
            when {
                expression { fileExists('.ci-pushed-backend') || fileExists('.ci-pushed-frontend') }
            }
            steps {
                container('gitops') {
                    echo "=== Updating Image Tags in CD Repository ==="
                    sh '''
                    set -eu
                    apk add --no-cache git yq >/dev/null

                    ASKPASS_SCRIPT="/tmp/git-askpass-$$.sh"
                    CD_DIR="/tmp/cd-repo-$$"
                    cleanup() {
                        rm -rf "$CD_DIR" "$ASKPASS_SCRIPT"
                    }
                    trap cleanup EXIT

                    cat <<'EOF' > "$ASKPASS_SCRIPT"
#!/bin/sh
case "$1" in
  *Username*) printf '%s\n' "$CD_GIT_USER" ;;
  *Password*) printf '%s\n' "$CD_GIT_TOKEN" ;;
esac
EOF
                    chmod 700 "$ASKPASS_SCRIPT"
                    export GIT_ASKPASS="$ASKPASS_SCRIPT"
                    export GIT_TERMINAL_PROMPT=0

                    git clone --depth 1 --branch "$CD_REPO_BRANCH" "$CD_REPO_URL" "$CD_DIR"

                    PUSHED_BACKEND=0
                    PUSHED_FRONTEND=0
                    [ -f .ci-pushed-backend ] && PUSHED_BACKEND=1
                    [ -f .ci-pushed-frontend ] && PUSHED_FRONTEND=1

                    cd "$CD_DIR"
                    git config user.name "$CD_GIT_USER"
                    git config user.email "$CD_GIT_EMAIL"

                    export NEW_TAG="${BUILD_NUMBER}"
                    if [ "$PUSHED_BACKEND" -eq 1 ]; then
                        yq -i "${CD_BACKEND_TAG_PATH} = strenv(NEW_TAG)" "$CD_VALUES_FILE"
                    fi
                    if [ "$PUSHED_FRONTEND" -eq 1 ]; then
                        yq -i "${CD_FRONTEND_TAG_PATH} = strenv(NEW_TAG)" "$CD_VALUES_FILE"
                    fi

                    if git diff --quiet; then
                        echo "No image tag changes detected in ${CD_VALUES_FILE}."
                        exit 0
                    fi

                    git add "$CD_VALUES_FILE"
                    git commit -m "chore(ci): update image tags to build #${BUILD_NUMBER}"

                    for attempt in 1 2 3; do
                        if git push origin "$CD_REPO_BRANCH"; then
                            exit 0
                        fi
                        echo "Push failed (attempt ${attempt}), rebasing and retrying..."
                        git pull --rebase origin "$CD_REPO_BRANCH"
                    done
                    echo "Failed to push CD repo updates after 3 attempts." >&2
                    exit 1
                    '''
                }
            }
        }
    }

    post {
        always {
            sh 'rm -f .ci-pushed-backend .ci-pushed-frontend'
        }
        success {
            echo "CI Pipeline completed successfully! Build #${BUILD_NUMBER}"
        }
        failure {
            echo "CI Pipeline failed. Check the stage logs above."
        }
    }
}
