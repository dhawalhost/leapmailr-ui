# Kubernetes manifests (optional)

These manifests are optional helpers if you are managing configuration alongside this repo.

## Frontend

- `leapmailr-frontend-configmap.yaml`: non-secret configuration for the UI.

Recommended for GitOps: if you later add Secrets, use Sealed Secrets / External Secrets instead of committing a plaintext Secret.

`NEXT_PUBLIC_API_URL` is built into the image, so changing it in this ConfigMap has no effect. Releases use `https://api.leapmailr.dhawalhost.com/api/v1` unless the CircleCI project settings set another address. The chart doesn't use the ConfigMap.
