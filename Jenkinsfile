def apiBuilt = false
def frontBuilt = false

pipeline {
    agent any

    triggers {
        githubPush()
    }

    environment {
        DOCKER_HUB_CREDS = 'docker-hub-creds'
        GITOPS_REPO_URL  = 'https://github.com/julianot93/schedconnect-gitops.git'
        GITOPS_BRANCH    = 'main'
        GITOPS_CREDS_ID  = 'github-gitops-token'
    }

    stages {

        stage('Check Docker & Git') {
            steps {
                sh '''#!/bin/bash
                set -euo pipefail
                docker version
                git --version
                python3 --version
                '''
            }
        }

        stage('Build & Push Backend') {
            when {
                changeset "backend/**"
            }
            steps {
                dir('backend') {
                    withCredentials([usernamePassword(
                        credentialsId: "${DOCKER_HUB_CREDS}",
                        usernameVariable: 'DOCKER_USERNAME',
                        passwordVariable: 'DOCKER_PASSWORD'
                    )]) {
                        sh '''#!/bin/bash
                        set +x
                        set -euo pipefail
                        echo "$DOCKER_PASSWORD" | docker login -u "$DOCKER_USERNAME" --password-stdin

                        VERSION="${BUILD_NUMBER}"
                        docker build -t "${DOCKER_USERNAME}/schedconnect-api:${VERSION}" .
                        docker tag "${DOCKER_USERNAME}/schedconnect-api:${VERSION}" "${DOCKER_USERNAME}/schedconnect-api:latest"

                        docker push "${DOCKER_USERNAME}/schedconnect-api:${VERSION}"
                        docker push "${DOCKER_USERNAME}/schedconnect-api:latest"
                        '''
                    }
                }
                script { apiBuilt = true }
            }
            
        }

        stage('Build & Push Frontend') {
            when {
                changeset "frontend/**"
            }
            steps {
                dir('frontend') {
                    withCredentials([usernamePassword(
                        credentialsId: "${DOCKER_HUB_CREDS}",
                        usernameVariable: 'DOCKER_USERNAME',
                        passwordVariable: 'DOCKER_PASSWORD'
                    )]) {
                        sh '''#!/bin/bash
                        set +x
                        set -euo pipefail
                        echo "$DOCKER_PASSWORD" | docker login -u "$DOCKER_USERNAME" --password-stdin

                        VERSION="${BUILD_NUMBER}"
                        docker build -t "${DOCKER_USERNAME}/schedconnect-front:${VERSION}" .
                        docker tag "${DOCKER_USERNAME}/schedconnect-front:${VERSION}" "${DOCKER_USERNAME}/schedconnect-front:latest"

                        docker push "${DOCKER_USERNAME}/schedconnect-front:${VERSION}"
                        docker push "${DOCKER_USERNAME}/schedconnect-front:latest"
                        '''
                    }
                }
                script { frontBuilt = true }
            }
            
        }

        
        stage('GitOps Update Manifests') {
            when {
                expression { return apiBuilt || frontBuilt }
            }
            steps {
                withCredentials([
                    string(
                        credentialsId: "${GITOPS_CREDS_ID}",
                        variable: 'GIT_TOKEN'
                    ),
                    usernamePassword(
                        credentialsId: "${DOCKER_HUB_CREDS}",
                        usernameVariable: 'DOCKER_HUB_USER',
                        passwordVariable: 'DOCKER_PASSWORD'
                    )
                ]) {
                    withEnv([
                        "API_BUILT=${apiBuilt}",
                        "FRONT_BUILT=${frontBuilt}"
                    ]) {
                        sh '''#!/bin/bash
                        set +x
                        set -euo pipefail

                        WORKDIR="${WORKSPACE}/_gitops_tmp"
                        rm -rf "$WORKDIR"
                        trap 'rm -rf "$WORKDIR"' EXIT

                        git clone --depth 1 --branch "${GITOPS_BRANCH}" \
                            "https://x-access-token:${GIT_TOKEN}@github.com/julianot93/schedconnect-gitops.git" \
                            "$WORKDIR"

                        cd "$WORKDIR"

                        git config user.name "Jenkins CI"
                        git config user.email "jenkins@schedconnect.local"

                        cp "${WORKSPACE}/jenkins/gitops/bump_manifests.py" .
                        python3 bump_manifests.py

                        git add apps/schedconnect/

                        if ! git diff --cached --quiet; then
                            git commit -m "ci(schedconnect): update image tags to ${BUILD_NUMBER}"
                            git push origin "${GITOPS_BRANCH}"
                        else
                            echo "No GitOps manifest changes detected."
                        fi
                        '''
                    }
                }
            }
        }
    }
}