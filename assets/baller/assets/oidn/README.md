# Open Image Denoise weights (path traced export only)

`rt_hdr_alb_nrm.tza` (HDR, albedo + normal guided) and `rt_hdr_alb_nrm_small.tza` (faster, lower quality):
Intel Open Image Denoise trained weights, Apache-2.0 (https://github.com/RenderKit/oidn-weights),
as redistributed by oidn-webgpu (https://github.com/pissang/oidn-webgpu/tree/main/weights).

Loaded by `src/render3d/pathtrace.ts` (OIDN_WEIGHTS) when a path traced export runs without motion blur.
