# Python Environments and Shared CephFS PVCs on EIDF

Keep source code, lockfiles, datasets, and checkpoints on `/data` (NFS). Put Python virtual environments and `hf`/`torch` caches on a **ReadWriteMany CephFS PVC** (`csi-cephfs-sc`) mounted at `/pvc` to avoid NFS small-file metadata bottlenecks and login-VM `local_lock=none` (`flock`) stalls. Official docs: <https://docs.eidf.ac.uk/services/gpuservice/shared-cephfs/>

## GPU Job PVC mount snippet

Create the PVC (`templates/PVC/pvc.template.yaml`) and build `/pvc/envs/<ENV_NAME>` (`templates/PVC/env-build.template.yaml`), then mount `<PVC_NAME>` alongside `dshm` and `nfs` in GPU Jobs:

A fresh `csi-cephfs-sc` PVC is owned by `root` with mode 0755, so a non-root GPU Job cannot write to it. If env-build has not run on the PVC yet, also copy env-build's `init-pvc-perms` init container (with its requests and limits) into the Job's `spec.template.spec`. It mounts only `/pvc` and does nothing once the PVC is already owned by you.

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

## Login VM local venv (optional IDE / lint use)

CephFS PVCs mount only in pods. On login VMs, keep any lightweight IDE venv in `/tmp` and ignore `.venv` **without a trailing slash** in `.gitignore` (`.venv/` misses symlinks):

```bash
python3 -m venv "/tmp/${USER}-venv"
rm -rf .venv   # remove any pre-existing NFS .venv directory before symlinking
ln -sfn "/tmp/${USER}-venv" .venv
```

## Caveats

- **Pod-only & not backed up:** `/pvc` is inaccessible from login VMs and consumes namespace quota (`kubectl -n eidf105ns describe resourcequota`); treat `/pvc` as rebuildable from `/data` lockfiles.
- **Updating dependencies:** Edit the lockfile/`requirements.txt` on `/data` and rerun `env-build` (or build a new `<ENV_NAME>` so running Jobs are unaffected).
- **`HF_HUB_ENABLE_HF_TRANSFER`:** Images such as `rasin/apps:conda` export `HF_HUB_ENABLE_HF_TRANSFER=1` without `hf_transfer` installed; include `hf_transfer` or run `unset HF_HUB_ENABLE_HF_TRANSFER`.
