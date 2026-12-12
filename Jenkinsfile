pipeline {
  agent any
  triggers { githubPush() }
  options { disableConcurrentBuilds() }
  environment {
    DEPLOY_ROOT = '/home/ssm-user/fitmyfeat-deploy'
  }
  stages {
    stage('Changes') {
      steps {
        sh '''
          set -eu
          rm -f .deploy-needed
          branch="${GIT_BRANCH:-main}"
          branch="${branch#origin/}"
          if [ "$branch" != "main" ]; then
            echo "Skipping branch $branch"
            exit 0
          fi
          prev="${GIT_PREVIOUS_COMMIT:-}"
          if [ -z "$prev" ]; then
            echo deploy > .deploy-needed
            exit 0
          fi
          if ! git cat-file -e "$prev^{commit}" 2>/dev/null || ! git diff --name-only "$prev" "$GIT_COMMIT" > .changed; then
            echo deploy > .deploy-needed
            exit 0
          fi
          if grep -Eq '^(app/|components/|lib/|hooks/|providers/|public/|types/|constants/|scripts/|package.json$|pnpm-lock.yaml$|next.config.ts$|tsconfig.json$|eslint.config.mjs$|proxy.ts$|instrumentation.ts$|Jenkinsfile$|\.github/workflows/deploy\.yml$)' .changed; then
            echo deploy > .deploy-needed
          else
            echo "No runtime files changed."
          fi
        '''
      }
    }
    stage('Release') {
      when { expression { return fileExists('.deploy-needed') } }
      steps {
        sh '''
          set -eu
          arch="$(uname -m)"
          tag="web-${GIT_COMMIT}"
          url="https://github.com/sazzzzid/fitmyfeat/releases/download/${tag}/fitmyfeat-web-${arch}.tar.gz"
          rm -f web.tar.gz
          ready=0
          try=0
          while [ "$try" -lt 80 ]; do
            if curl -fL --retry 0 -o web.tar.gz "$url"; then
              ready=1
              break
            fi
            try=$((try + 1))
            echo "Waiting for $url"
            sleep 15
          done
          if [ "$ready" != 1 ]; then
            echo "The GitHub build did not publish $url" >&2
            exit 1
          fi
          rm -rf prebuilt
          mkdir -p prebuilt
          tar -xzf web.tar.gz -C prebuilt
          bash scripts/release.sh "$WORKSPACE/prebuilt"
        '''
      }
    }
  }
}
