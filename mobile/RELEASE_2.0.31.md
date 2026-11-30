# Android 2.0.31 — image transport and connectivity audit

- Treat native Internet reachability as a hint; attempt the real API when the network link is available.
- Reconcile durable checklist receipt races and retain the original UUID and image files.
- Persist small and nested images and clean partial local writes.
- Apply a bounded aggregate JPEG budget and image-aware timeout.
- Store validated JPGs that meet site dimension limits without repeated host-side recompression.
- Production authenticated uploads on real devices remain a separate acceptance gate.
