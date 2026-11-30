pipeline {
  agent any
  triggers { githubPush() }
  options { disableConcurrentBuilds() }
  environment {
    DEPLOY_ROOT = '/home/ssm-user/fitmyfeat-deploy'
  }
  stages {
    stage('Install') {
      steps {
        sh 'pnpm install --frozen-lockfile'
      }
    }
    stage('Check') {
      steps {
        sh 'pnpm test'
        sh 'pnpm exec tsc --noEmit'
        sh 'pnpm lint'
      }
    }
    stage('Build') {
      steps {
        sh 'cp "$DEPLOY_ROOT/shared/.env.local" .env.local'
        sh 'pnpm build'
      }
    }
    stage('Release') {
      steps {
        sh 'bash scripts/release.sh "$WORKSPACE"'
      }
    }
  }
}
