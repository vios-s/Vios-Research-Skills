# Python Environments and NFS Performance on EIDF

Putting Python virtual environments (`.venv`), conda environments, or `pip`/`uv`/Hugging Face caches directly on `/data` (NFS) causes multi-minute installs, slow imports, and package-manager `flock` hangs on login VMs. Use a shared **CephFS ReadWriteMany (RWX) PVC** (`csi-cephfs-sc`) mounted at `/pvc` for environments and caches, and keep `/data` for code, lockfiles, datasets, and checkpoints.

For EIDF's official shared storage documentation, see: <https://docs.eidf.ac.uk/services/gpuservice/shared-cephfs/>

## Why NFS (`/data`) is slow or hangs for Python environments

A typical ML environment (`torch`, `diffusers`, `transformers`, etc.) creates 5,000–30,000+ small files in `site-packages`. Two properties of the shared NFS mount hurt this workload:

1. **Metadata round-trip cost:** Creating, deleting, and cold-reading thousands of tiny `.py`/`.so` files over NFS adds massive metadata latency.
2. **Locking semantics (`local_lock=none` on login VMs):** Login VMs mount `/data` NFS with `local_lock=none`, which causes `uv`/`pip` advisory lock (`flock`) operations to stall or fail on the login VM while creating virtualenvs on `/data`.

### Measured EIDF storage benchmark

Measured in a CPU-only pod on EIDF (`gpu8-vm38`, 2026-12-08) syncing a 90-package CUDA 12.6 lockfile (`requirements/cu126.lock`):

| Operation | Local `/tmp` (`emptyDir`) | CephFS RWX PVC (`csi-cephfs-sc`) | NFS (`/data`) |
|---|---|---|---|
| `flock` + `lockf` microbenchmark | `0.0370 s` | `0.0302 s` | `0.0477 s` (hangs on login VM `local_lock=none`) |
| `uv venv` | `0.2664 s` | `0.1401 s` | `1.2948 s` |
| `uv pip sync` (90 packages) | `54.17 s` (cold cache) | `12.78 s` (warm cache) | `1043.24 s` (~17.4 min, warm cache — **81.6× slower** than PVC) |
| Cold import (`torch`, `diffusers`, `transformers`) run 1 / run 2 | `13.44 s / 5.18 s` | `23.11 s / 6.03 s` | `>120 s (timeout) / 67.34 s` |
| 5,000 × 4 KiB files (create / stat / delete) | `0.196 s / 0.019 s / 0.082 s` | `2.023 s / 0.020 s / 1.652 s` | `184.534 s / 0.932 s / 71.963 s` |

## Recommended storage layout

| Storage tier | Access scope | What to store here |
|---|---|---|
| **NFS (`/data/users/<USERNAME>/`, `/data/datasets/`)** | Login VMs + all pods (`ReadWriteMany`) | Git repositories, source code, lockfiles (`requirements.lock`, `pyproject.toml`), shared datasets, checkpoints, experiment logs. |
| **CephFS RWX PVC (`/pvc`)** | Pods only (`ReadWriteMany`, persistent across Jobs) | `/pvc/python` (standalone Python binaries), `/pvc/envs/<ENV_NAME>` (virtual environments), `/pvc/hf` (`HF_HOME`), `/pvc/cache` (`TORCH_HOME`). |
| **Pod local `/tmp` (`emptyDir`)** | Single pod only (ephemeral) | `UV_CACHE_DIR=/tmp/uv-cache` during environment builds; temporary scratch or staged tarred datasets for hot I/O. |

### Login VM setup (optional local IDE / lint environment)

CephFS PVCs are only mountable inside Kubernetes pods, not on login VMs. Never create `.venv` directly on `/data`. If you need a lightweight environment for linting, editing, or launching `kubectl` from a login VM:

1. Create the venv in `/tmp` and symlink `.venv` if tools expect `.venv` in the repo root:

   ```bash
   python3 -m venv "/tmp/${USER}-venv"
   rm -rf .venv   # remove any pre-existing NFS .venv directory before symlinking
   ln -sfn "/tmp/${USER}-venv" .venv
   ```

2. Ignore `.venv` **without a trailing slash** in `.gitignore` (`.venv`, **not** `.venv/`). Git treats patterns ending in `/` as directories only, which leaves a `.venv` symlink untracked and noisy in `git status`.

## Step-by-step: building and using a CephFS PVC environment

### 1. Create the RWX PVC

Fill `templates/PVC/pvc.template.yaml` and create it once per user/project (e.g. `<PVC_NAME>` = `<username_safe>-shared`, `<PVC_SIZE>` = `100Gi`):

```bash
kubectl -n eidf105ns create -f pvc.<username_safe>.<project>.yaml
kubectl -n eidf105ns get pvc <PVC_NAME>   # wait until STATUS is Bound
```

Because `accessModes` is `ReadWriteMany` and `storageClassName` is `csi-cephfs-sc`, multiple GPU and CPU jobs can mount the same PVC concurrently.

### 2. Build the environment with a CPU-only builder Job

Fill `templates/PVC/env-build.template.yaml` and submit it:

```bash
kubectl -n eidf105ns create -f job.<username_safe>.env-build.yaml
kubectl -n eidf105ns get pods -l owner=<username> -w
kubectl -n eidf105ns logs -f <pod-name>
```

Why `env-build.template.yaml` is structured the way it is:

- **One-time root `initContainer` (`init-pvc-perms`)**: Newly provisioned `csi-cephfs-sc` PVCs mount with `0755 root:root` permissions, which fails with `Permission denied` for non-root `<USER_ID>:<GROUP_ID>` containers. The `init-pvc-perms` container mounts **only `/pvc`** (never `/data`), checks `stat -c '%u:%g' /pvc`, and runs `chown <USER_ID>:<GROUP_ID> /pvc && chmod 2775 /pvc` when needed.
- **Portable standalone Python (`UV_PYTHON_INSTALL_DIR=/pvc/python`)**: Installing Python onto `/pvc/python` instead of symlinking `/usr/bin/python3` guarantees `/pvc/envs/<ENV_NAME>/bin/python` resolves identically inside any GPU base image (`nvidia/cuda`, `pytorch/pytorch`, `ubuntu`, etc.).
- **Ephemeral `uv` cache (`UV_CACHE_DIR=/tmp/uv-cache`, `UV_LINK_MODE=copy`)**: Wheel downloads and unpack buffers stay in fast local `/tmp` and never pollute `/data` NFS or consume PVC quota.

### 3. Mount and use `/pvc` in GPU Jobs

Add the PVC volume and mount alongside `dshm` and `nfs` in your GPU Job YAML (for example based on `CUDA/job.template.yaml`):

```yaml
          env:
            - name: PYTHONUNBUFFERED
              value: "1"
            - name: VIRTUAL_ENV
              value: "/pvc/envs/<ENV_NAME>"
            - name: PATH
              value: "/pvc/envs/<ENV_NAME>/bin:/usr/local/nvidia/bin:/usr/local/cuda/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
            - name: HF_HOME
              value: "/pvc/hf"
            - name: TORCH_HOME
              value: "/pvc/cache/torch"
            - name: XDG_CACHE_HOME
              value: "/pvc/cache"
          command: ["/bin/bash", "-ce"]
          args:
            - |
              # Some cluster base images set HF_HUB_ENABLE_HF_TRANSFER=1 without
              # installing hf_transfer; unset to avoid Hub download errors.
              unset HF_HUB_ENABLE_HF_TRANSFER
              <COMMAND>
          volumeMounts:
            - { name: dshm, mountPath: /dev/shm }
            - { name: nfs,  mountPath: /data }
            - { name: pvc,  mountPath: /pvc }
      volumes:
        - name: dshm
          emptyDir:
            medium: Memory
            sizeLimit: 32Gi
        - name: nfs
          nfs:
            server: 10.24.2.112
            path: /
        - name: pvc
          persistentVolumeClaim:
            claimName: <PVC_NAME>
```

## Caveats and best practices

- **Pods only:** You cannot `ls /pvc` from a login VM. If you need to inspect files on `/pvc`, run a short interactive pod or copy outputs to `/data`.
- **No backups / quota-counted:** EIDF CephFS PVCs are **not backed up** and count toward the namespace storage quota (`kubectl -n eidf105ns describe resourcequota`). Keep all source code, lockfiles, datasets, and checkpoints on `/data`, and treat `/pvc/envs/*` and `/pvc/hf/*` as disposable/rebuildable.
- **Updating dependencies:** Edit your lockfile or `requirements.txt` on `/data` and re-run `env-build` (or create a new `<ENV_NAME>` such as `proj-cu126-v2` so running jobs keep their existing environment intact).
- **`HF_HUB_ENABLE_HF_TRANSFER`:** Base images such as `rasin/apps:conda` sometimes export `HF_HUB_ENABLE_HF_TRANSFER=1` without `hf_transfer` installed, causing `huggingface_hub` to fail. Either install `hf_transfer` in your lockfile or run `unset HF_HUB_ENABLE_HF_TRANSFER` in your job command.
