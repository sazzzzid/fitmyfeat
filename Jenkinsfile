pipeline {
  agent any
  triggers { githubPush() }
  stages {
    stage('Deploy production') {
      steps {
        sh 'bash scripts/deploy.sh'
      }
    }
  }
}
