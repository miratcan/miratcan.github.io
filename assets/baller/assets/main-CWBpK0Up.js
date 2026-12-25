var e=class{dims=[];paddedDims=[];layout=`x`;dataType=`Float32`;getByteSize(){let e=1;for(let t of this.paddedDims)e*=t;return this.dataType===`Float32`?e*=4:this.dataType===`Float16`&&(e*=2),e}},t=class{desc;data;constructor(e,t){this.desc=e,this.data=t}},n=class{_view;offset=0;constructor(e){this._view=e}read(e){let t=this._view,n=this.offset;switch(this.offset+=e,e){case 1:return t.getUint8(n);case 2:return t.getUint16(n,!0);case 4:return t.getUint32(n,!0);case 8:return Number(t.getBigUint64(n,!0));default:throw Error(`unsupported read size`)}}};function r(r){let i=new Uint8Array(r),a=new n(new DataView(r));if(a.read(2)!==16855)throw Error(`invalid or corrupted weights blob`);let o=a.read(1);if(a.read(1),o!==2)throw Error(`unsupported weights blob version`);a.offset=a.read(8);let s=a.read(4),c=/* @__PURE__ */ new Map;for(let n=0;n<s;++n){let n=new e,r=a.read(2),o=new TextDecoder().decode(i.subarray(a.offset,a.offset+r));a.offset+=r;let s=a.read(1);for(let e=0;e<s;++e)n.dims.push(a.read(4));n.paddedDims=[...n.dims],new TextDecoder().decode(i.subarray(a.offset,a.offset+s))===`oihw`&&(n.layout=`oihw`),a.offset+=s;let l=String.fromCharCode(a.read(1));if(l===`f`)n.dataType=`Float32`;else if(l===`h`)n.dataType=`Float16`;else throw Error(`invalid tensor data type`);let u=a.read(8),d=i.slice(u,u+n.getByteSize());c.set(o,new t(n,d))}return c}function i(e,t){return e.channels===t.channels}var a=class{autoUpdateOutputBuffer=!0;_label;_device;_outputBuffers={};_pipeline;_bindGroups=[];_needsUpdatePipeline=!0;_needsResizeBuffer=!0;_inputs=[];_outputs=[];_uniforms=[];_uniformBuffers={};_width=10;_height=10;_execWidth;_execHeight;_csCode=``;_csMain;_csDefine;_groupOffsets={inputs:0,uniforms:1,outputs:2};constructor(e,t,n){this._label=e,this._device=t,this._csMain=n.csMain,this._csDefine=n.csDefine,this._inputs=n.inputs,this._outputs=n.outputs,this._uniforms=n.uniforms,this.autoUpdateOutputBuffer=n.autoUpdateOutputBuffer??!0,n.uniforms.forEach(e=>{this._uniformBuffers[e.label]=t.createBuffer({label:this._label,size:e.data.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this._device.queue.writeBuffer(this._uniformBuffers[e.label],0,e.data)})}setCSCode({csDefine:e,csMain:t}){this._csDefine=e,this._csMain=t,this._needsUpdatePipeline=!0}setSize(e,t){e=Math.ceil(e),t=Math.ceil(t);let n=e!==this._width||t!==this._height;this._width=e,this._height=t,n&&(this._needsResizeBuffer=!0,this._needsUpdatePipeline=!0)}setExecuteSize(e,t){e=Math.ceil(e),t=Math.ceil(t),this._execWidth=e,this._execHeight=t}setOutputParams(e){this.autoUpdateOutputBuffer&&this._updateOutputBuffers(e),this._needsUpdatePipeline=!0}setOutputBuffers(e){this._outputBuffers=Object.keys(e).reduce((t,n)=>(t[n]={buffer:e[n],params:{channels:4}},t),{})}setUniform(e,t){let n=this._uniformBuffers[e];this._device.queue.writeBuffer(n,0,t)}getOutput(e){return this._needsResizeBuffer&&this.autoUpdateOutputBuffer&&(this._resizeOutputBuffers(),this._needsResizeBuffer=!1),this._outputBuffers[e].buffer}dispose(e=!0){Object.keys(this._uniformBuffers).forEach(e=>{this._uniformBuffers[e].destroy()}),e&&Object.keys(this._outputBuffers).forEach(e=>{this._outputBuffers[e].buffer.destroy()})}_createBuffer(e){let t=this._width*this._height*4*4;return this._device.createBuffer({label:this._label,size:Math.max(t,80),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})}_resizeOutputBuffers(){let e=this._outputBuffers;for(let t in e){let{buffer:n,params:r}=e[t];n.destroy(),e[t].buffer=this._createBuffer(r)}}_updateOutputBuffers(e){let t=this._outputBuffers;for(let n in e){let r=e[n];i(r,t[n]?.params||{})||(t[n]?.buffer.destroy(),t[n]={buffer:this._createBuffer(r),params:r})}}_updatePipeline(e,t){if(!this._needsUpdatePipeline)return;this._needsUpdatePipeline=!1;let n=this._device,r=this._getFullCs(e,t);r!==this._csCode&&(this._csCode=r,this._pipeline=n.createComputePipeline({label:this._label,layout:`auto`,compute:{module:n.createShaderModule({label:this._label,code:r}),entryPoint:`main`}}),this._updateBindGroups())}_getFullCs(e,t){let n=this._inputs,r=this._uniforms,i=0,a=this._groupOffsets={inputs:0,uniforms:0,outputs:0};return n.length>0&&i++,r.length>0&&(a.uniforms=i,i++),a.outputs=i,`
${n.sort().map((n,r)=>{let i=`@group(${a.inputs}) @binding(${r}) `,o=`in_${n}`;return t[n]===`texture`?`${i} var ${o}: texture_2d<f32>;`:`${i} var<storage, read> ${o}: array<vec${e[n].channels}f>;`}).join(`
`)}
${this._uniforms.map((e,t)=>`@group(${a.uniforms}) @binding(${t}) var<uniform> ${e.label}: ${e.type};`).join(`
`)}

${this._outputs.map((e,t)=>`@group(${a.outputs}) @binding(${t}) var<storage, read_write> out_${e}: array<vec${this._outputBuffers[e].params.channels}f>;`).join(`
`)}
${this._csDefine??``}
@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) globalId: vec3u) {
${this._csMain}
}
`}_updateBindGroups(){let e=[],t=this._device,n=this._groupOffsets;this._uniforms.length>0&&(e[n.uniforms]=t.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(n.uniforms),entries:this._uniforms.map((e,t)=>({binding:t,resource:{buffer:this._uniformBuffers[e.label]}}))})),this._bindGroups=e}createPass(e,t){this._needsResizeBuffer&&this.autoUpdateOutputBuffer&&(this._resizeOutputBuffers(),this._needsResizeBuffer=!1);let n=this._inputs.reduce((e,n)=>(e[n]=t[n].buffer?`buffer`:`texture`,e),{});this._updatePipeline(t,n);let r=this._groupOffsets;this._inputs.length>0&&(this._bindGroups[r.inputs]=this._device.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(r.inputs),entries:this._inputs.map((e,n)=>({binding:n,resource:t[e].buffer?{buffer:t[e].buffer}:t[e].texture.createView()}))})),this._bindGroups[r.outputs]=this._device.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(r.outputs),entries:this._outputs.map((e,t)=>({binding:t,resource:{buffer:this._outputBuffers[e].buffer}}))});let i=e.beginComputePass();i.setPipeline(this._pipeline),this._bindGroups.forEach((e,t)=>{i.setBindGroup(t,e)}),i.dispatchWorkgroups(Math.ceil((this._execWidth??this._width)/8),Math.ceil((this._execHeight??this._height)/8),1),i.end()}};const o=34028234663852886e22;function s(e,t,n){return Number.isNaN(e)?0:Math.min(Math.max(e,t),n)}const c=`
const FLT_MAX = 3.4028234663852886e38;
fn sanitize(v: vec3f, lo: f32, hi: f32) -> vec3f {
  let bits = bitcast<vec3u>(v);
  let magnitude = bits & vec3u(0x7fffffffu);
  let negative = (bits & vec3u(0x80000000u)) != vec3u(0u);
  let infinite = select(vec3f(hi), vec3f(lo), negative);
  let clamped = select(clamp(v, vec3f(lo), vec3f(hi)), infinite, magnitude == vec3u(0x7f800000u));
  return select(clamped, vec3f(0.0), magnitude > vec3u(0x7f800000u));
}
`,l=1412.83765,u=1.64593172,d=.431384981,f=-.00294139609,p=.192653254,m=.00626026094,h=.998620152,g=15794576e-13,_=.0322087631,v=.00223151711,y=.370974749,b=T(65504),x=1/b,S=b,C=Math.log(65505),w=1/C;function T(e){return e<=g?l*e:e<=_?u*e**d+f:p*Math.log(e+m)+h}function E(e){return e<=v?e/l:e<=y?((e-f)/u)**(1/d):Math.exp((e-h)/p)-m}function ee(e,t){return t===`log`?Math.log(e+1)*w:T(e)*x}function te(e,t){return t===`log`?Math.exp(e*C)-1:E(e*S)}function ne({data:e,channels:t,inputScale:n,transfer:r=`pu`}){let i=new Float32Array(e);for(let e=0;e<i.length;e+=t)for(let t=0;t<3;t++)i[e+t]=ee(s(i[e+t]*n,0,o),r);return i}function D({data:e,channels:t,inputScale:n,transfer:r=`pu`}){let i=new Float32Array(e),a=1/n;for(let e=0;e<i.length;e+=t)for(let t=0;t<3;t++)i[e+t]=te(s(i[e+t],0,o),r)*a;return i}function re({data:e,channels:t}){let n=0;for(let r=0;r<e.length;r+=t){let t=s(e[r],0,o),i=s(e[r+1],0,o),a=s(e[r+2],0,o),c=.212671*t+.71516*i+.072169*a;n+=Math.log2(c+1e-4)}let r=e.length/t;return .18/2**(n/r)}const ie=`
const a = ${l};
const b = ${u};
const c = ${d};
const d = ${f};
const e = ${p};
const f = ${m};
const g = ${h};
const y0 =${g};
const y1 =${_};
const x0 =${v};
const x1 =${y};

const normScale = ${x};
const rcpNormScale = ${S};
`;function ae(e){return`
${ie}
const logXMax = ${C};
const logNormScale = ${w};
${e===`log`?`fn HDRForward(y: f32) -> f32 { return log(y + 1.0) * logNormScale; }`:`fn HDRForward(y: f32) -> f32 {
  if (y <= y0) { return a * y * normScale; }
  else if (y <= y1) { return (b * pow(y, c) + d) * normScale; }
  else { return (e * log(y + f) + g) * normScale; }
}`}`}function oe(e){return`
${ie}
const logXMax = ${C};
${e===`log`?`fn HDRInverse(x: f32) -> f32 { return exp(x * logXMax) - 1.0; }`:`fn HDRInverse(x: f32) -> f32 {
  let y = x * rcpNormScale;
  if (y <= x0) { return y / a; }
  else if (y <= x1) { return pow((y - d) / b, 1 / c); }
  else { return exp((y - g) / e) - f; }
}`}
`}var se=class{x;y;width;height;constructor(e,t,n,r){this.x=e,this.y=t,this.width=n,this.height=r}};function ce(e,t,n){return t?`let color = sanitize(vec3f(1.0 - col.a), 0.0, 1.0);`:e?`let scaled = sanitize(col.rgb * ${n}, 0.0, FLT_MAX);
let color = vec3f(HDRForward(scaled.r), HDRForward(scaled.g), HDRForward(scaled.b));`:`let color = sanitize(col.rgb, 0.0, 1.0);`}var le=class{_device;_isHDR;_hdrTransfer;_inputPassAux;_inputPassColor;_outputPass;_copyPass;_packedInputPipelines=/* @__PURE__ */ new Map;_packedInputUniform;_isInputTexture;_denoiseAlpha;constructor(e,t,n=`pu`){this._device=e,this._isHDR=t,this._hdrTransfer=n;let r=[{label:`inputScale`,type:`f32`,data:new Float32Array([1])},{label:`inputSize`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)},{label:`outputSize`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)},{label:`inputOffset`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)}];this._inputPassAux=new a(`inputPassAux`,this._device,{inputs:[`color`,`albedo`,`normal`],outputs:[`color`,`albedo`,`normal`],uniforms:r,csDefine:``,csMain:``}),this._inputPassColor=new a(`inputPassColor`,this._device,{inputs:[`color`],outputs:[`color`],uniforms:r,csDefine:``,csMain:``}),this._outputPass=new a(`outputPass`,this._device,{inputs:[`color`,`raw`],outputs:[`color`],uniforms:[{label:`inputScale`,type:`f32`,data:new Float32Array([1])},{label:`inputSize`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)},{label:`outputSize`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)},{label:`imageSize`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)},{label:`inputOffset`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)},{label:`outputOffset`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)}],csDefine:``,csMain:``}),this._copyPass=new a(`copyPass`,this._device,{inputs:[`color`],outputs:[`color`],autoUpdateOutputBuffer:!1,uniforms:[{label:`size`,type:`vec2i`,data:/* @__PURE__ */ new Int32Array(2)}],csMain:`
if (any(globalId.xy >= vec2u(size))) {
  return;
}
let outIdx = i32(globalId.x + globalId.y * u32(size.x));
out_color[outIdx] = textureLoad(in_color, globalId.xy, 0);
`}),this._inputPassAux.setOutputParams({color:{channels:3},albedo:{channels:3},normal:{channels:3}}),this._inputPassColor.setOutputParams({color:{channels:3}}),this._outputPass.setOutputParams({color:{channels:4}})}_updatePasses(e,t=!1){if(this._isInputTexture===e&&this._denoiseAlpha===t)return;this._isInputTexture=e,this._denoiseAlpha=t;let n=this._isHDR,r=ae(this._hdrTransfer)+c;function i(t){return e?`textureLoad(in_${t}, vec2u(inputPosition), 0)`:`in_${t}[inIdx]`}function a(e){return`
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let outIdx = y * outputSize.x + x;
let inputPosition = vec2i(x, y) + inputOffset;
// Padding is zero in network space, including when denoising inverted alpha.
if (any(inputPosition < vec2i(0)) || any(inputPosition >= inputSize)) {
  ${e.map(e=>`out_${e}[outIdx] = vec3f(0.0);`).join(`
  `)}
  return;
}
`}let o=`
let inIdx = inputPosition.y * inputSize.x + inputPosition.x;
let col = ${i(`color`)};

${ce(n,t,`inputScale`)}
out_color[outIdx] = color;
`;this._inputPassAux.setCSCode({csDefine:r,csMain:`
${a([`color`,`albedo`,`normal`])}
${o}
let alb = ${i(`albedo`)};
let nor = ${i(`normal`)};
// Normals arrive [0, 1]-encoded, so OIDN's [-1, 1] clamp becomes [0, 1].
out_normal[outIdx] = sanitize(nor.rgb, 0.0, 1.0);
out_albedo[outIdx] = sanitize(alb.rgb, 0.0, 1.0);
  `}),this._inputPassColor.setCSCode({csDefine:r,csMain:`
${a([`color`])}
${o}
`}),this._outputPass.setCSCode({csDefine:oe(this._hdrTransfer)+c,csMain:`
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let inIdx = (y + inputOffset.y) * inputSize.x + x + inputOffset.x;
let outIdx = (y + outputOffset.y) * imageSize.x + x + outputOffset.x;
let col = in_color[inIdx];
let raw = ${e?`textureLoad(in_raw, globalId.xy + vec2u(outputOffset), 0)`:`in_raw[outIdx]`};

// The network output may contain negative values or NaNs.
let denoised = sanitize(col.rgb, 0.0, ${n&&!t?`FLT_MAX`:`1.0`});
if (${t}) {
  out_color[outIdx] = vec4f(raw.rgb, 1.0 - denoised.r);
}
else if (${n}) {
  out_color[outIdx] = vec4f(
    vec3f(HDRInverse(denoised.r), HDRInverse(denoised.g), HDRInverse(denoised.b)) / inputScale,
    // Pick the alpha
    raw.a
  );
}
else {
  out_color[outIdx] = vec4f(denoised, raw.a);
}
`})}setImageSize(e,t){this._outputPass.setUniform(`imageSize`,new Int32Array([e,t])),this._outputPass.setSize(e,t),this._copyPass.setSize(e,t),this._copyPass.setUniform(`size`,new Int32Array([e,t]))}setInputTile(e){let t=new Int32Array([e.width,e.height]);this._outputPass.setUniform(`inputSize`,t)}setOutputTile(e,t){let n=this._outputPass,r=new Int32Array([e.width,e.height]),i=e.x-t.x,a=e.y-t.y;n.setUniform(`outputSize`,r),n.setUniform(`inputOffset`,new Int32Array([i,a])),n.setUniform(`outputOffset`,new Int32Array([e.x,e.y])),n.setExecuteSize(r[0],r[1])}forward(e,t,n,r,i,a,o,s){let c=r instanceof GPUTexture;this._updatePasses(c,o);let l=i&&a?this._inputPassAux:this._inputPassColor;l.setUniform(`inputSize`,new Int32Array([e,t])),l.setUniform(`inputOffset`,new Int32Array([n.x,n.y])),l.setUniform(`outputSize`,new Int32Array([n.width,n.height])),l.setSize(n.width,n.height);let u=s??this._device.createCommandEncoder();function d(e){return e instanceof GPUTexture?{texture:e,channels:4}:{buffer:e,channels:4}}return i&&a?this._inputPassAux.createPass(u,{color:d(r),albedo:d(i),normal:d(a)}):this._inputPassColor.createPass(u,{color:d(r)}),s||this._device.queue.submit([u.finish()]),i&&a?{color:this._inputPassAux.getOutput(`color`),albedo:this._inputPassAux.getOutput(`albedo`),normal:this._inputPassAux.getOutput(`normal`)}:{color:this._inputPassColor.getOutput(`color`)}}forwardPacked(e,t,n,r,i,a,o,s=!1){let l=this._device;this._updatePasses(!1,s);let u=`${r}/${t.length}/${s}`,d=this._packedInputPipelines.get(u);if(!d){let e=[`color`,`albedo`,`normal`].slice(0,t.length),n=e.flatMap(e=>[`r`,`g`,`b`].map(t=>`${e}.${t}`)),i=Math.ceil(n.length/4),a=r===`fp16`?`vec4<f16>`:`vec4f`,o=`
${r===`fp16`?`enable f16;`:``}
${ae(this._hdrTransfer)}
${c}
struct Params {
  imageSize: vec2i,
  tileSize: vec2i,
  tileOffset: vec2i,
}
${e.map((e,t)=>`@group(0) @binding(${t}) var<storage, read> in_${e}: array<vec4f>;`).join(`
`)}
@group(0) @binding(${e.length}) var<storage, read_write> outData: array<${a}>;
@group(0) @binding(${e.length+1}) var<uniform> params: Params;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let xy = vec2i(gid.xy);
  if (any(xy >= params.tileSize)) { return; }
  let outIdx = (xy.y * params.tileSize.x + xy.x) * ${i};
  let position = xy + params.tileOffset;
  if (any(position < vec2i(0)) || any(position >= params.imageSize)) {
    ${Array.from({length:i},(e,t)=>`outData[outIdx + ${t}] = ${a}(0.0);`).join(`
    `)}
    return;
  }
  let inIdx = position.y * params.imageSize.x + position.x;
  let col = in_color[inIdx];
  ${ce(this._isHDR,s,`1.0`)}
  ${e.slice(1).map(e=>`let ${e} = sanitize(in_${e}[inIdx].rgb, 0.0, 1.0);`).join(`
  `)}
  ${Array.from({length:i},(e,t)=>{let r=[0,1,2,3].map(e=>n[t*4+e]??`0.0`);return`outData[outIdx + ${t}] = ${a}(vec4f(${r.join(`, `)}));`}).join(`
  `)}
}`;d=l.createComputePipeline({label:`oidn/forward-packed`,layout:`auto`,compute:{module:l.createShaderModule({code:o}),entryPoint:`main`}}),this._packedInputPipelines.set(u,d)}let f=this._packedInputUniform??=l.createBuffer({label:`oidn/forward-packed/params`,size:24,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});l.queue.writeBuffer(f,0,new Int32Array([i,a,o.width,o.height,o.x,o.y]));let p=l.createBindGroup({layout:d.getBindGroupLayout(0),entries:[...t,n,f].map((e,t)=>({binding:t,resource:{buffer:e}}))}),m=e.beginComputePass({label:`oidn/forward-packed`});m.setPipeline(d),m.setBindGroup(0,p),m.dispatchWorkgroups(Math.ceil(o.width/8),Math.ceil(o.height/8)),m.end()}inverse(e,t,n){let r=this._device,i=n??r.createCommandEncoder(),a=this._outputPass;return a.createPass(i,{color:{buffer:e,channels:4},raw:t instanceof GPUBuffer?{buffer:t,channels:4}:{texture:t,channels:4}}),n||this._device.queue.submit([i.finish()]),a.getOutput(`color`)}copyInputDataToOutput(e,t){let n=t??this._device.createCommandEncoder(),r=this._outputPass.getOutput(`color`),i=this._copyPass;e instanceof GPUTexture?(i.setOutputBuffers({color:r}),i.createPass(n,{color:{texture:e,channels:4}})):n.copyBufferToBuffer(e,0,r,0,r.size),t||this._device.queue.submit([n.finish()])}dispose(){this._packedInputUniform?.destroy(),this._packedInputPipelines.clear(),this._outputPass.dispose(),this._inputPassAux.dispose(),this._inputPassColor.dispose(),this._copyPass.dispose(!1)}};function ue(e,t){return Math.ceil(e/t)*t}function de(e,t){return Math.floor(e/t)*t}function fe(e,t,n){return{start:Math.round(n*e/t),end:Math.round((n+1)*e/t)}}function pe(e,t,n,r=0){let i=t-e,a=Math.max(r,ue(i,16)),o=e-Math.floor((a-i)/2);return o=he(o,0,Math.max(0,n-a)),{start:o,end:o+a}}function me(e,t,n,r){if(!Number.isInteger(e)||e<=0||!Number.isInteger(t)||t<=0)throw Error(`Tile grid dimensions must be positive integers`);if(!Number.isFinite(n)||n<=0)throw Error(`Maximum tile size must be positive`);if(!Number.isFinite(r)||r<0)throw Error(`Tile overlap must be non-negative`);let i=Math.max(16,de(n,16)),a=ue(r,16),o=Math.max(1,Math.ceil(e/i)),s=Math.max(1,Math.ceil(t/i)),c=[],l=0,u=0;for(let n=0;n<s;n++){let r=fe(t,s,n);for(let i=0;i<o;i++){let d=fe(e,o,i),f={start:i===0?d.start:Math.max(0,d.start-a),end:i===o-1?d.end:Math.min(e,d.end+a)},p={start:n===0?r.start:Math.max(0,r.start-a),end:n===s-1?r.end:Math.min(t,r.end+a)},m=pe(f.start,f.end,e),h=pe(p.start,p.end,t),g={x:d.start,y:r.start,width:d.end-d.start,height:r.end-r.start},_={x:m.start,y:h.start,width:m.end-m.start,height:h.end-h.start};l=Math.max(l,g.width),u=Math.max(u,g.height),c.push({column:i,row:n,input:_,output:g})}}let d=()=>new Set(c.map(({input:e})=>`${e.width}x${e.height}`));if(d().size>2){let n=Math.max(...c.map(({input:e})=>e.width)),r=Math.max(...c.map(({input:e})=>e.height));if(c.reduce((e,{input:t})=>e+n*t.height,0)<=c.reduce((e,{input:t})=>e+t.width*r,0))for(let t of c){let r=pe(t.input.x,t.input.x+t.input.width,e,n);t.input.x=r.start,t.input.width=r.end-r.start}else for(let e of c){let n=pe(e.input.y,e.input.y+e.input.height,t,r);e.input.y=n.start,e.input.height=n.end-n.start}}let f=d(),p=c.reduce((e,{input:t})=>e+t.width*t.height,0);return{columns:o,rows:s,overlap:a,maxOutputWidth:l,maxOutputHeight:u,inputPixelCount:p,inputShapeCount:f.size,tiles:c}}function he(e,t,n){return Math.min(Math.max(e,t),n)}function ge(e,t){let n=[...e].sort((e,t)=>e-t);return n[Math.ceil(n.length*t)-1]}var _e=class{enabled;maxTileSize;minTileSize;targetTileTimeMs;_tileSize;_adjustmentStep;_smoothedTileTimeMs;_completeExecutionsSinceChange=0;constructor(e,t=!0){let n=typeof t==`object`?t:{};this.enabled=t!==!1,this.maxTileSize=Math.max(16,de(e,16)),this.minTileSize=he(ue(n.minTileSize??256,16),16,this.maxTileSize),this.targetTileTimeMs=Math.max(1,n.targetTileTimeMs??16),this._adjustmentStep=Math.max(16,ue(n.adjustmentStep??16,16)),this._tileSize=this.enabled?he(ue(n.initialTileSize??432,16),this.minTileSize,this.maxTileSize):this.maxTileSize}get tileSize(){return this._tileSize}observe(e){if(!this.enabled||e.length===0)return!1;let t=e.filter(e=>Number.isFinite(e)&&e>=0);if(t.length===0)return!1;let n=ge(t.length>=3?t.slice(1):t,.75);if(this._smoothedTileTimeMs=this._smoothedTileTimeMs===void 0?n:this._smoothedTileTimeMs*.65+n*.35,this._completeExecutionsSinceChange++,this._completeExecutionsSinceChange<2)return!1;let r=this._tileSize;return this._smoothedTileTimeMs>this.targetTileTimeMs*1.25?r-=this._adjustmentStep:this._smoothedTileTimeMs<this.targetTileTimeMs*.65&&(r+=this._adjustmentStep),r=he(ue(r,16),this.minTileSize,this.maxTileSize),r!==this._tileSize&&(this._tileSize=r,this._smoothedTileTimeMs=void 0,this._completeExecutionsSinceChange=0,!0)}};function O(e,t){return{op:`conv2d`,id:e,input:t,weight:`${e}.weight`,bias:`${e}.bias`,activation:`relu`,padding:`same`}}function ve(e,t){return{op:`maxPool2d`,id:e,input:t,size:2,stride:2,padding:`same`}}function ye(e,t){return{op:`upsample2d`,id:e,input:t,scale:2,mode:`nearest`}}function be(e,t,n){return{op:`concat`,id:e,inputs:[t,n],axis:`channels`}}const xe=[{schemaVersion:1,id:`oidn-unet-small-v1`,family:`oidn-unet-small`,input:`input`,output:`dec_conv0`,receptiveField:174,nodes:[O(`enc_conv0`,`input`),O(`enc_conv1`,`enc_conv0`),ve(`pool1`,`enc_conv1`),O(`enc_conv2`,`pool1`),ve(`pool2`,`enc_conv2`),O(`enc_conv3`,`pool2`),ve(`pool3`,`enc_conv3`),O(`enc_conv4`,`pool3`),ve(`pool4`,`enc_conv4`),O(`enc_conv5a`,`pool4`),O(`enc_conv5b`,`enc_conv5a`),ye(`up4`,`enc_conv5b`),be(`concat4`,`up4`,`pool3`),O(`dec_conv4a`,`concat4`),O(`dec_conv4b`,`dec_conv4a`),ye(`up3`,`dec_conv4b`),be(`concat3`,`up3`,`pool2`),O(`dec_conv3a`,`concat3`),O(`dec_conv3b`,`dec_conv3a`),ye(`up2`,`dec_conv3b`),be(`concat2`,`up2`,`pool1`),O(`dec_conv2a`,`concat2`),O(`dec_conv2b`,`dec_conv2a`),ye(`up1`,`dec_conv2b`),be(`concat1`,`up1`,`input`),O(`dec_conv1a`,`concat1`),O(`dec_conv1b`,`dec_conv1a`),O(`dec_conv0`,`dec_conv1b`)]},{schemaVersion:1,id:`oidn-unet-large-v1`,family:`oidn-unet-large`,input:`input`,output:`dec_conv1c`,receptiveField:202,nodes:[O(`enc_conv1a`,`input`),O(`enc_conv1b`,`enc_conv1a`),ve(`pool1`,`enc_conv1b`),O(`enc_conv2a`,`pool1`),O(`enc_conv2b`,`enc_conv2a`),ve(`pool2`,`enc_conv2b`),O(`enc_conv3a`,`pool2`),O(`enc_conv3b`,`enc_conv3a`),ve(`pool3`,`enc_conv3b`),O(`enc_conv4a`,`pool3`),O(`enc_conv4b`,`enc_conv4a`),ve(`pool4`,`enc_conv4b`),O(`enc_conv5a`,`pool4`),O(`enc_conv5b`,`enc_conv5a`),ye(`up4`,`enc_conv5b`),be(`concat4`,`up4`,`pool3`),O(`dec_conv4a`,`concat4`),O(`dec_conv4b`,`dec_conv4a`),ye(`up3`,`dec_conv4b`),be(`concat3`,`up3`,`pool2`),O(`dec_conv3a`,`concat3`),O(`dec_conv3b`,`dec_conv3a`),ye(`up2`,`dec_conv3b`),be(`concat2`,`up2`,`pool1`),O(`dec_conv2a`,`concat2`),O(`dec_conv2b`,`dec_conv2a`),ye(`up1`,`dec_conv2b`),be(`concat1`,`up1`,`input`),O(`dec_conv1a`,`concat1`),O(`dec_conv1b`,`dec_conv1a`),O(`dec_conv1c`,`dec_conv1b`)]}];function Se(e){let t=/* @__PURE__ */ new Set;for(let n of e.nodes)n.op===`conv2d`&&(t.add(n.weight),t.add(n.bias));return t}function Ce(e){return e.desc.getByteSize()}function we(e){return[...e].sort().join(`, `)}function Te(e,t=xe){let n=t.filter(t=>{let n=Se(t);return[...n].some(t=>!e.has(t))?!1:t.allowAdditionalTensors===!0||[...e.keys()].every(e=>n.has(e))});if(n.length===1)return n[0];throw n.length>1?Error(`Ambiguous OIDN model topology: ${n.map(e=>e.id).join(`, `)}`):Error(`Unsupported OIDN model topology. TZA tensors: ${we([...e.keys()])}`)}function Ee(e,t,n){let r=e.get(t);if(!r)throw Error(`Model ${n} is missing tensor ${t}`);if(r.data.byteLength!==Ce(r))throw Error(`Tensor ${t} has ${r.data.byteLength} bytes, expected ${Ce(r)}`);return r}function De(e,t=Te(e)){if(t.schemaVersion!==1)throw Error(`Unsupported model descriptor schema ${t.schemaVersion}`);let n=Se(t);if(!t.allowAdditionalTensors){let r=[...e.keys()].filter(e=>!n.has(e));if(r.length>0)throw Error(`Model ${t.id} has unexpected tensors: ${we(r)}`)}let r=/* @__PURE__ */ new Map,i=/* @__PURE__ */ new Map,a=/* @__PURE__ */ new Map,o=/* @__PURE__ */ new Set([t.input]),s,c,l=(e,n)=>{let i=r.get(e);if(i===void 0)throw Error(`Model ${t.id} node ${n} reads unknown or forward value ${e}`);return i};for(let n of t.nodes){if(o.has(n.id))throw Error(`Model ${t.id} produces duplicate value ${n.id}`);if(n.op===`conv2d`){let o=Ee(e,n.weight,t.id),u=Ee(e,n.bias,t.id),d=o.desc.dims;if(o.desc.layout!==`oihw`||d.length!==4)throw Error(`Tensor ${n.weight} must use OIHW layout`);if(d[2]!==3||d[3]!==3)throw Error(`Tensor ${n.weight} must use a 3x3 kernel`);if(u.desc.layout!==`x`||u.desc.dims.length!==1)throw Error(`Tensor ${n.bias} must be a one-dimensional bias`);if(u.desc.dims[0]!==d[0])throw Error(`Tensor ${n.bias} has ${u.desc.dims[0]} channels, expected ${d[0]}`);if(o.desc.dataType!==u.desc.dataType)throw Error(`Weight and bias dtype differ for ${n.id}`);if(c&&c!==o.desc.dataType)throw Error(`Mixed tensor dtypes are not supported by model ${t.id}`);c=o.desc.dataType,n.input===t.input&&s===void 0&&(s=d[1],r.set(t.input,s));let f=l(n.input,n.id);if(f!==d[1])throw Error(`Tensor ${n.weight} expects ${d[1]} input channels, but ${n.input} provides ${f}`);r.set(n.id,d[0]),i.set(n.id,{weight:o,bias:u,inputChannels:d[1],outputChannels:d[0],kernelHeight:d[2],kernelWidth:d[3]}),a.set(n.id,{inputChannels:d[1],outputChannels:d[0]})}else if(n.op===`concat`){if(n.inputs.length<2)throw Error(`Concat ${n.id} requires at least two inputs`);let e=n.inputs.reduce((e,t)=>e+l(t,n.id),0);r.set(n.id,e)}else r.set(n.id,l(n.input,n.id));o.add(n.id)}if(s===void 0||c===void 0)throw Error(`Model ${t.id} has no convolution reading its input`);let u=r.get(t.output);if(u===void 0)throw Error(`Model ${t.id} output ${t.output} is not produced`);if(u!==3)throw Error(`Model ${t.id} must produce 3 channels, got ${u}`);return{spec:t,inputChannels:s,outputChannels:u,tensorDataType:c,channelsByValue:r,convChannels:a,convTensors:i}}function Oe(e){return e.op===`concat`?e.inputs:[e.input]}function ke(e){let t=/* @__PURE__ */ new Map;for(let n of e.nodes)for(let e of Oe(n)){let r=t.get(e)??[];r.push(n),t.set(e,r)}return t}function Ae(e,t,n){let r=e.get(t);if(r!==void 0&&r.length===1&&r[0].op===n)return r[0]}function je(e,t={}){let n=e.spec,r=ke(n),i=new Map(n.nodes.map(e=>[e.id,e])),a=/* @__PURE__ */ new Set,o=/* @__PURE__ */ new Map,s=0,c=0;if(t.fuseConvPool!==!1)for(let e of n.nodes){if(e.op!==`conv2d`||e.activation!==`relu`)continue;let n=Ae(r,e.id,`maxPool2d`);n&&n.op===`maxPool2d`&&n.size===2&&n.stride===2&&(!t.fuseConvPoolLayers||t.fuseConvPoolLayers.has(e.id))&&(a.add(e.id),o.set(n.id,{op:`fusedConvReluMaxPool2d`,id:n.id,input:e.input,conv:e,pool:n}),s++)}if(t.fuseUpsampleConcatConv!==!1)for(let t of n.nodes){if(t.op!==`conv2d`)continue;let n=i.get(t.input);if(n?.op!==`concat`||n.inputs.length!==2||Ae(r,n.id,`conv2d`)?.id!==t.id)continue;let s=e.channelsByValue.get(n.inputs[0]);if(s===void 0||s%4!=0)continue;let l=n.inputs.map(e=>{let t=i.get(e);return t?.op===`upsample2d`&&t.scale===2&&t.mode===`nearest`&&Ae(r,t.id,`concat`)?.id===n.id?{value:t.input,upsample:t}:{value:e}});if(l.filter(e=>e.upsample).length===1){a.add(n.id);for(let e of n.inputs){let t=i.get(e);t?.op===`upsample2d`&&a.add(t.id)}o.set(t.id,{op:`fusedUpsampleConcatConv2d`,id:t.id,inputs:l,conv:t}),c++}}let l=[];for(let e of n.nodes){let t=o.get(e.id);t?l.push(t):a.has(e.id)||l.push(e)}return{spec:n,nodes:l,fusions:{convPool:s,upsampleConcatConv:c}}}function Me(e){return e.op===`concat`?e.inputs:e.op===`fusedUpsampleConcatConv2d`?e.inputs.map(e=>e.value):[e.input]}function Ne(e,t){return e.width===t.width&&e.height===t.height}function Pe(e,t,n,r){if(!Number.isInteger(t)||t<=0||!Number.isInteger(n)||n<=0)throw Error(`Invalid model input size ${t}x${n}`);let i=je(e,r),a={width:t,height:n,channels:e.inputChannels},o=/* @__PURE__ */ new Map([[e.spec.input,a]]),s=[],c=(e,t)=>{let n=o.get(e);if(!n)throw Error(`Planned node ${t} reads missing value ${e}`);return n};for(let t of i.nodes){let n;if(t.op===`conv2d`){let r=c(t.input,t.id);n={width:r.width,height:r.height,channels:e.convChannels.get(t.id).outputChannels}}else if(t.op===`maxPool2d`){let e=c(t.input,t.id);n={width:Math.ceil(e.width/2),height:Math.ceil(e.height/2),channels:e.channels}}else if(t.op===`upsample2d`){let e=c(t.input,t.id);n={width:e.width*2,height:e.height*2,channels:e.channels}}else if(t.op===`concat`){let e=t.inputs.map(e=>c(e,t.id));if(e.some(t=>!Ne(t,e[0])))throw Error(`Concat ${t.id} has mismatched spatial shapes`);n={width:e[0].width,height:e[0].height,channels:e.reduce((e,t)=>e+t.channels,0)}}else if(t.op===`fusedConvReluMaxPool2d`){let r=c(t.input,t.id);n={width:Math.ceil(r.width/2),height:Math.ceil(r.height/2),channels:e.convChannels.get(t.conv.id).outputChannels}}else{let r=t.inputs.map(e=>{let n=c(e.value,t.id);return e.upsample?{...n,width:n.width*2,height:n.height*2}:n});if(r.some(e=>!Ne(e,r[0])))throw Error(`Fused decoder ${t.id} has mismatched spatial shapes`);n={width:r[0].width,height:r[0].height,channels:e.convChannels.get(t.conv.id).outputChannels}}o.set(t.id,n),s.push(n)}let l=/* @__PURE__ */ new Map;i.nodes.forEach((e,t)=>{for(let n of Me(e))l.set(n,t)}),l.set(e.spec.output,i.nodes.length);let u=i.nodes.map((e,t)=>({node:e,outputShape:s[t],lastUse:l.get(e.id)??t}));return{...i,inputShape:a,valueShapes:o,plannedNodes:u}}const k={MAP_READ:1,MAP_WRITE:2,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128,INDIRECT:256,QUERY_RESOLVE:512},Fe={READ:1,WRITE:2};function Ie(e,t,n=!1){let r=e===`fp16`?2:4;return(100*t+(n?9*t*4:0))*4*r}function Le(e){return e===`fp16`?`vec4<f16>`:`vec4<f32>`}function Re(e){return e===`fp16`?`enable f16;
`:``}function ze(e,t,n){let r=e=>`${n}[weightBase + ${e}u]`;return e===`fp16`?`
        let inputValue = vec4<f16>(${t});
        var partial = vec4<f16>(0.0h);
        partial = fma(${r(0)}, vec4<f16>(inputValue.x), partial);
        partial = fma(${r(1)}, vec4<f16>(inputValue.y), partial);
        partial = fma(${r(2)}, vec4<f16>(inputValue.z), partial);
        partial = fma(${r(3)}, vec4<f16>(inputValue.w), partial);
        acc += vec4<f32>(partial);
`:`
        let inputValue = vec4<f32>(${t});
        acc = fma(vec4<f32>(${r(0)}), vec4<f32>(inputValue.x), acc);
        acc = fma(vec4<f32>(${r(1)}), vec4<f32>(inputValue.y), acc);
        acc = fma(vec4<f32>(${r(2)}), vec4<f32>(inputValue.z), acc);
        acc = fma(vec4<f32>(${r(3)}), vec4<f32>(inputValue.w), acc);
`}function Be(e,t,n,r=!1){if(!Number.isInteger(n)||n<1)throw Error(`Final RGB shader requires positive input blocks, got ${n}`);let i=Le(e),a=100*n,o=9*n*4,s=t===`relu`?`max(acc, vec4<f32>(0.0))`:`acc`,c=ze(e,`inputTile[patchBase + inputBlock]`,r?`weightTile`:`weights`);return`${Re(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, read> inputData: array<${i}>;
@group(0) @binding(1) var<storage, read> weights: array<${i}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<vec4<f32>>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${i}, ${a}>;
${r?`var<workgroup> weightTile: array<${i}, ${o}>;`:``}

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear = localId.y * 8u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${a}u;
    loadIndex += 64u
  ) {
    let tilePixel = loadIndex / ${n}u;
    let inputBlock = loadIndex % ${n}u;
    let tileX = tilePixel % 10u;
    let tileY = tilePixel / 10u;
    let inputX = i32(workgroupId.x * 8u + tileX) - 1;
    let inputY = i32(workgroupId.y * 8u + tileY) - 1;
    var value = ${i}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (u32(inputY) * params.inputWidth + u32(inputX)) *
        ${n}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputTile[loadIndex] = value;
  }

${r?`  for (
    var loadIndex = localLinear;
    loadIndex < ${o}u;
    loadIndex += 64u
  ) {
    weightTile[loadIndex] = weights[loadIndex];
  }

`:``}  // Out-of-range invocations must reach this barrier before returning.
  workgroupBarrier();

  let outputInBounds =
    gid.x < params.outputWidth &&
    gid.y < params.outputHeight &&
    gid.z < params.outputBlocks;
  if (!outputInBounds) {
    return;
  }

  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) {
      continue;
    }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) {
        continue;
      }
      let patchBase =
        ((localId.y + ky) * 10u + localId.x + kx) *
        ${n}u;
      for (var inputBlock = 0u; inputBlock < ${n}u; inputBlock++) {
        let weightBase =
          ((ky * 3u + kx) * ${n}u + inputBlock) * 4u;
        ${c}
      }
    }
  }

  let outputIndex =
    (gid.y * params.outputWidth + gid.x) * 1u + gid.z;
  outputData[outputIndex] = ${s};
}
`}var Ve=class{_stats=/* @__PURE__ */ new Map;track(e,t){let n=this._stats.get(e);return n||(n={created:0,destroyed:0,live:0,peakLive:0,resources:/* @__PURE__ */ new Set},this._stats.set(e,n)),n.resources.has(t)||(n.resources.add(t),n.created++,n.live++,n.peakLive=Math.max(n.peakLive,n.live)),t}release(e,t,n){if(!t)return!1;let r=this._stats.get(e);if(!r?.resources.delete(t))return!1;try{n()}finally{r.destroyed++,r.live--}return!0}snapshot(e=0){let t=0,n=0,r=0,i=0,a={};for(let[e,o]of this._stats){let s={created:o.created,destroyed:o.destroyed,live:o.live,peakLive:o.peakLive};a[e]=s,t+=s.live,n+=s.created,r+=s.destroyed,i+=s.peakLive}return{live:t,created:n,destroyed:r,peakLive:i,pending:e,byKind:a}}};const He=/* @__PURE__ */ new WeakMap;function Ue(e){let t=He.get(e);return t||(t=/* @__PURE__ */ new Map,He.set(e,t)),t}function We(e,t){return 18*(t+2)*(e+1)*8}function A(e){let[t,n]=e.workgroupSize;return{workgroupX:t,workgroupY:n,rowsPerThread:e.rowsPerThread,tileM:n*e.rowsPerThread,tileNBlocks:t,tileKBlocks:8}}function j(e){let t=A(e),n=e.sharedLayout===`padded`||e.sharedLayout===`padded-input`,r=e.sharedLayout===`padded`||e.sharedLayout===`padded-weights`;return{input:t.tileM*t.tileKBlocks+(n?t.workgroupY:0),weights:t.tileKBlocks*t.tileNBlocks*(r?5:4)}}function Ge(e,t){return t.sharedLayout===`padded`||t.sharedLayout===`padded-input`?`(${e}) + (${e}) / ${t.rowsPerThread*8}u`:e}function Ke(e,t){return t.sharedLayout===`padded`||t.sharedLayout===`padded-weights`?`(${e}) + (${e}) / 4u`:e}function qe(e,t){return Math.ceil(e/t)*t}function M(e){return Math.ceil(e/4)}function Je(e,t){return e.width*e.height*M(e.channels)*4*t}let Ye;function Xe(e){let t=e&32768?-1:1,n=e>>>10&31,r=e&1023;return n===0?t*r*2**-24:n===31?r===0?t*(1/0):NaN:t*(1+r/1024)*2**(n-15)}const Ze=/* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(4));function Qe(e){Ze.setFloat32(0,e);let t=Ze.getUint32(0),n=t>>>16&32768,r=t>>>23&255,i=t&8388607;if(r===255)return n|31744|(i?512:0);let a=r-127+15;if(a>=31)return n|31744;if(a<=0){if(a<-10)return n;let e=i|8388608,t=14-a,r=e>>>t,o=e&(1<<t)-1,s=1<<t-1;return n|(o>s||o===s&&r&1?r+1:r)}let o=a<<10|i>>>13,s=i&8191;return n|(s>4096||s===4096&&o&1?o+1:o)}function $e(){if(!Ye){Ye=/* @__PURE__ */ new Float32Array(65536);for(let e=0;e<Ye.length;e++)Ye[e]=Xe(e)}return Ye}function et(e){if(e.desc.dataType===`Float32`)return new Float32Array(e.data.buffer,e.data.byteOffset,e.data.byteLength/4);let t=new Uint16Array(e.data.buffer,e.data.byteOffset,e.data.byteLength/2),n=new Float32Array(t.length);if(t.length<4096)for(let e=0;e<t.length;e++)n[e]=Xe(t[e]);else{let e=$e();for(let r=0;r<t.length;r++)n[r]=e[t[r]]}return n}function tt(e,t,n,r){let i=qe(n.byteLength,4),a=e.createBuffer({label:t,size:i,usage:r,mappedAtCreation:!0});return new Uint8Array(a.getMappedRange()).set(n),a.unmap(),a}function nt(e,t,n){let r=new Uint32Array(qe(n.length,4));return r.set(n),tt(e,t,new Uint8Array(r.buffer,r.byteOffset,r.byteLength),k.UNIFORM)}function rt(e,t,n,r,i){let a=M(n.inputChannels),o=M(n.outputChannels),s=o*n.kernelHeight*n.kernelWidth*a*4*4,c=r===`fp16`&&n.weight.desc.dataType===`Float16`,l=r===`fp16`?new Uint16Array(s):void 0,u=l?void 0:new Float32Array(s),d=c?new Uint16Array(n.weight.data.buffer,n.weight.data.byteOffset,n.weight.data.byteLength/2):void 0,f=d?void 0:et(n.weight);for(let e=0;e<o;e++)for(let t=0;t<n.kernelHeight;t++)for(let r=0;r<n.kernelWidth;r++)for(let s=0;s<a;s++)for(let c=0;c<4;c++){let p=e*4+c;for(let m=0;m<4;m++){let h=s*4+m,g=(i===`k-major`?(((t*n.kernelWidth+r)*a+s)*o+e)*16:(((e*n.kernelHeight+t)*n.kernelWidth+r)*a+s)*16)+m*4+c;if(p<n.outputChannels&&h<n.inputChannels){let e=((p*n.inputChannels+h)*n.kernelHeight+t)*n.kernelWidth+r;l?l[g]=d?d[e]:Qe(f[e]):u[g]=f[e]}}}let p=new Float32Array(o*4);p.set(et(n.bias));let m=tt(e,`oidn/${t}/weights/${r}/${i}`,l?new Uint8Array(l.buffer):new Uint8Array(u.buffer),k.STORAGE);try{return{weights:m,weightLayout:i,bias:tt(e,`oidn/${t}/bias`,new Uint8Array(p.buffer),k.STORAGE)}}catch(e){throw m.destroy(),e}}function N(e){return e===`fp16`?`vec4<f16>`:`vec4<f32>`}function P(e){return e===`fp16`?`enable f16;
`:``}function F(e,t){return t===`fp16`?`vec4<f16>(${e})`:e}function I(e,t){return t===`relu`?`max(${e}, vec4<f32>(0.0))`:e}function it(e,t,n){return n===`fp32`?`
let inputValue = vec4<f32>(${e});
let weightBase = ${t};
acc = fma(vec4<f32>(weights[weightBase]), vec4<f32>(inputValue.x), acc);
acc = fma(vec4<f32>(weights[weightBase + 1u]), vec4<f32>(inputValue.y), acc);
acc = fma(vec4<f32>(weights[weightBase + 2u]), vec4<f32>(inputValue.z), acc);
acc = fma(vec4<f32>(weights[weightBase + 3u]), vec4<f32>(inputValue.w), acc);
`:`
let inputValue = vec4<f16>(${e});
let weightBase = ${t};
var partial = vec4<f16>(0.0h);
partial = fma(weights[weightBase], vec4<f16>(inputValue.x), partial);
partial = fma(weights[weightBase + 1u], vec4<f16>(inputValue.y), partial);
partial = fma(weights[weightBase + 2u], vec4<f16>(inputValue.z), partial);
partial = fma(weights[weightBase + 3u], vec4<f16>(inputValue.w), partial);
acc += vec4<f32>(partial);
`}function at(e,t,n){let r=n===`fp16`?`vec4<f16>`:`vec4<f32>`;return`
let inputValue = ${r}(${e});
let weightBase = ${t};
${n===`fp16`?`var partial = vec4<f16>(0.0h);
partial = fma(subgroupBroadcast(weights[weightBase], 0u), ${r}(inputValue.x), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), ${r}(inputValue.y), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), ${r}(inputValue.z), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), ${r}(inputValue.w), partial);
acc += vec4<f32>(partial);`:`acc = fma(subgroupBroadcast(weights[weightBase], 0u), vec4<f32>(inputValue.x), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), vec4<f32>(inputValue.y), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), vec4<f32>(inputValue.z), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), vec4<f32>(inputValue.w), acc);`}
`}function ot(e,t,n){return e===`fp16`&&(t.loadMode===`packed-all`||n&&t.loadMode===`packed-weights`)}function st(e,t){return t?`bitcast<vec4<f16>>(${e})`:e}function ct(e,t){let{rowsPerThread:n,tileNBlocks:r,tileKBlocks:i}=A(t);if(!t.unrollRows||t.accumulationOrder===`row-major`)return lt(e,t);let a=`(tileK * ${r}u + localId.x) * ${t.sharedLayout===`padded`||t.sharedLayout===`padded-weights`?5:4}u`,o=Array.from({length:n},(e,t)=>t),s=N(e);return`
    ${e===`fp16`?o.map(e=>`var partial${e} = vec4<f16>(0.0h);`).join(`
    `):``}
    for (var tileK = 0u; tileK < ${i}u; tileK++) {
      let weightBase = ${a};
      let w0 = weightTile[weightBase];
      let w1 = weightTile[weightBase + 1u];
      let w2 = weightTile[weightBase + 2u];
      let w3 = weightTile[weightBase + 3u];
      ${o.map(r=>{let a=Ge(`(localId.y * ${n}u + ${r}u) * ${i}u + tileK`,t),o=e===`fp16`?`partial${r}`:`acc[${r}]`;return`let v${r} = inputTile[${a}];\n      `+[`x`,`y`,`z`,`w`].map((e,t)=>`${o} = fma(w${t}, ${s}(v${r}.${e}), ${o});`).join(`
      `)}).join(`
      `)}
    }
    ${e===`fp16`?o.map(e=>`acc[${e}] += vec4<f32>(partial${e});`).join(`
    `):``}
`}function lt(e,t){let{rowsPerThread:n,tileNBlocks:r,tileKBlocks:i}=A(t),a=Ge(`tileSpatial * ${i}u + tileK`,t),o=`(tileK * ${r}u + localId.x) * ${t.sharedLayout===`padded`||t.sharedLayout===`padded-weights`?5:4}u`;if(t.accumulationOrder===`row-major`){let t=N(e),r=e===`fp16`?`partial`:`acc[row]`;return`
    for (var row = 0u; row < ${n}u; row++) {
      ${e===`fp16`?`var partial = vec4<f16>(0.0h);`:``}
      let tileSpatial = localId.y * ${n}u + row;
      for (var tileK = 0u; tileK < ${i}u; tileK++) {
        let weightBase = ${o};
        let inputValue = inputTile[${a}];
        ${r} = fma(weightTile[weightBase], ${t}(inputValue.x), ${r});
        ${r} = fma(weightTile[weightBase + 1u], ${t}(inputValue.y), ${r});
        ${r} = fma(weightTile[weightBase + 2u], ${t}(inputValue.z), ${r});
        ${r} = fma(weightTile[weightBase + 3u], ${t}(inputValue.w), ${r});
      }
      ${e===`fp16`?`acc[row] += vec4<f32>(partial);`:``}
    }
`}return e===`fp16`?`
    var partial: array<vec4<f16>, ${n}>;
    for (var row = 0u; row < ${n}u; row++) {
      partial[row] = vec4<f16>(0.0h);
    }
    for (var tileK = 0u; tileK < ${i}u; tileK++) {
      let weightBase =
        ${o};
      for (var row = 0u; row < ${n}u; row++) {
        let tileSpatial =
          localId.y * ${n}u + row;
        let inputValue =
          inputTile[${a}];
        partial[row] = fma(
          weightTile[weightBase],
          vec4<f16>(inputValue.x),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f16>(inputValue.y),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f16>(inputValue.z),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f16>(inputValue.w),
          partial[row]
        );
      }
    }
    for (var row = 0u; row < ${n}u; row++) {
      acc[row] += vec4<f32>(partial[row]);
    }
`:`
    for (var tileK = 0u; tileK < ${i}u; tileK++) {
      let weightBase =
        ${o};
      for (var row = 0u; row < ${n}u; row++) {
        let tileSpatial =
          localId.y * ${n}u + row;
        let inputValue =
          inputTile[${a}];
        acc[row] = fma(
          weightTile[weightBase],
          vec4<f32>(inputValue.x),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f32>(inputValue.y),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f32>(inputValue.z),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f32>(inputValue.w),
          acc[row]
        );
      }
    }
`}function ut(e,t,n,r,i){let a=N(e),o=N(e),s=N(t),c=F(I(`acc`,n),t);return`${P(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, read> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${o}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${s}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${i}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
      let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${r}u;
      for (var inputBlock = 0u; inputBlock < ${r}u; inputBlock++) {
        ${it(`inputData[pixelBase + inputBlock]`,`((((gid.z * 3u + ky) * 3u + kx) * ${r}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${i}u + gid.z;
  outputData[outputIndex] = ${c};
}
`}function dt(e,t,n,r,i){let a=N(e),o=N(e),s=N(t),c=F(I(`acc`,n),t);return`${P(e)}
enable subgroups;
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, read> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${o}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${s}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let outputInBounds =
    gid.x < params.outputWidth && gid.y < params.outputHeight;
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    let clampedY = u32(clamp(inputY, 0, i32(params.inputHeight) - 1));
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      let clampedX = u32(clamp(inputX, 0, i32(params.inputWidth) - 1));
      let inputInBounds =
        outputInBounds && inputX >= 0 && inputY >= 0 &&
        inputX < i32(params.inputWidth) && inputY < i32(params.inputHeight);
      let pixelBase =
        (clampedY * params.inputWidth + clampedX) * ${r}u;
      for (var inputBlock = 0u; inputBlock < ${r}u; inputBlock++) {
        ${at(`select(${a}(0.0), inputData[pixelBase + inputBlock], inputInBounds)`,`((((gid.z * 3u + ky) * 3u + kx) * ${r}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  if (outputInBounds) {
    let outputIndex =
      (gid.y * params.outputWidth + gid.x) * ${i}u + gid.z;
    outputData[outputIndex] = ${c};
  }
}
`}function ft(e,t,n,r,i){let a=N(e),o=N(t),s=F(I(`acc`,n),t),c=100*r;return`${P(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, read> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${a}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${o}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputPatch: array<${a}, ${c}>;

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * 8u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${c}u;
    loadIndex += 64u
  ) {
    let patchPixel = loadIndex / ${r}u;
    let inputBlock = loadIndex % ${r}u;
    let patchX = patchPixel % 10u;
    let patchY = patchPixel / 10u;
    let inputX =
      i32(workgroupId.x * 8u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * 8u + patchY) - 1;
    var value = ${a}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (u32(inputY) * params.inputWidth + u32(inputX)) *
        ${r}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * 8u + localId.x;
  let outputY =
    workgroupId.y * 8u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${i}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * 10u + localId.x + kx) *
        ${r}u;
      for (var inputBlock = 0u; inputBlock < ${r}u; inputBlock++) {
        ${it(`inputPatch[patchBase + inputBlock]`,`((((outputBlock * 3u + ky) * 3u + kx) * ${r}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${i}u + outputBlock;
  outputData[outputIndex] = ${s};
}
`}function pt(e,t,n){let r=16*n/4*4,i=18*(n+2),a=e+1,o=e/8,s=[0,1,2,3],c=[0,1],l=[`x`,`y`,`z`,`w`],u=c.flatMap(e=>s.map(t=>`var acc${e}${t} = bias[outputBlock + ${e}u];`)).join(`
  `),d=c.flatMap(e=>s.map(t=>`var partial${e}${t} = vec4<f16>(0.0h);`)).join(`
      `),f=s.map(e=>`let v${e} = halo[patchBase + ${(e%2+Math.floor(e/2)*18)*a}u];`).join(`
        `),p=c.map(t=>`let weightBase${t} = ((outputBlock + ${t}u) * ${9*e}u + tap * ${e}u + chunk * 8u + b) * 4u;
        `+l.map((e,n)=>`let w${t}${n} = weights[weightBase${t} + ${n}u];
        `+s.map(r=>`partial${t}${r} = fma(w${t}${n}, vec4<f16>(v${r}.${e}), partial${t}${r});`).join(`
        `)).join(`
        `)).join(`
        `),m=c.flatMap(e=>s.map(t=>`acc${e}${t} += vec4f(partial${e}${t});`)).join(`
      `),h=t?`
  let position = origin / 2u;
  if (position.x < params.outputWidth && position.y < params.outputHeight) {
    let index = (position.y * params.outputWidth + position.x) * 8u + outputBlock;
    let right = origin.x + 1u < params.inputWidth;
    let bottom = origin.y + 1u < params.inputHeight;
    ${c.map(e=>`outputData[index + ${e}u] = vec4<f16>(max(max(max(acc${e}0, vec4f(0.0)),
      select(vec4f(0.0), acc${e}1, right)), max(select(vec4f(0.0), acc${e}2, bottom),
      select(vec4f(0.0), acc${e}3, right && bottom))));`).join(`
    `)}
  }`:s.map(e=>`
  let position${e} = origin + vec2u(${e%2}u, ${Math.floor(e/2)}u);
  if (position${e}.x < params.outputWidth && position${e}.y < params.outputHeight) {
    let index = (position${e}.y * params.outputWidth + position${e}.x) * 8u + outputBlock;
    ${c.map(t=>`outputData[index + ${t}u] = vec4<f16>(max(acc${t}${e}, vec4f(0.0)));`).join(`
    `)}
  }`).join(``);return`enable f16;
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
}
@group(0) @binding(0) var<storage, read> inputData: array<vec4<f16>>;
@group(0) @binding(1) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> bias: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> outputData: array<vec4<f16>>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> halo: array<vec4<f16>, ${i*a}>;

@compute @workgroup_size(8, ${n/2}, 4)
fn main(
  @builtin(local_invocation_id) localId: vec3u,
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) groupId: vec3u,
) {
  let tile = groupId.xy * vec2u(16u, ${n}u);
  let localOrigin = localId.xy * 2u;
  let origin = tile + localOrigin;
  let outputBlock = localId.z * 2u;
  ${u}
  for (var i = localIndex; i < ${i*e}u; i += ${r}u) {
    let pixel = i / ${e}u;
    let channel = i % ${e}u;
    let xy = vec2i(tile + vec2u(pixel % 18u, pixel / 18u)) - vec2i(1);
    var value = vec4<f16>(0.0h);
    if (all(xy >= vec2i(0)) && xy.x < i32(params.inputWidth) && xy.y < i32(params.inputHeight)) {
      let offset = (u32(xy.y) * params.inputWidth + u32(xy.x)) * ${e}u;
      value = inputData[offset + channel];
    }
    halo[pixel * ${a}u + channel] = value;
  }
  workgroupBarrier();
  for (var tap = 0u; tap < 9u; tap++) {
    let tapPosition = localOrigin + vec2u(tap % 3u, tap / 3u);
    let patchStart = (tapPosition.y * 18u + tapPosition.x) * ${a}u;
    for (var chunk = 0u; chunk < ${o}u; chunk++) {
      ${d}
      for (var b = 0u; b < 8u; b++) {
        let patchBase = patchStart + chunk * 8u + b;
        ${f}
        ${p}
      }
      ${m}
    }
  }
  ${h}
}
`}function mt(e,t){let n=[0,1,2,3],r=[0,1],i=[`x`,`y`,`z`,`w`],a=e+1,o=t+1,s=n=>{let r=n?10:18,i=n?6:10,s=n?t:e,c=n?o:a,l=n?`up`:`skip`,u=n?`upHalo`:`skipHalo`;return`
      for (var i = localIndex; i < ${r*i*s}u; i += 128u) {
        let pixel = i / ${s}u;
        let block = i % ${s}u;
        let xy = vec2i(tile${n?` / 2u`:``} + vec2u(pixel % ${r}u, pixel / ${r}u)) - vec2i(1);
        var v = vec4<f16>(0.0h);
        if (all(xy >= vec2i(0)) && xy.x < i32(params.${l}Width) && xy.y < i32(params.${l}Height)) {
          v = ${l}Input[(u32(xy.y) * params.${l}Width + u32(xy.x)) * ${s}u + block];
        }
        ${u}[pixel * ${c}u + block] = v;
      }`},c=s=>{let c=s?t:e,l=(s?4:9)*c,u=4*t*8*4,d=s?0:Ft*t*8*4,f=n.map(e=>{let t=e%2,n=Math.floor(e/2);return s?`let v${e} = upHalo[((localId.y + tap / 2u + ${n}u) * 10u + localId.x + tap % 2u + ${t}u) * ${o}u + channel];`:`let v${e} = skipHalo[((localId.y * 2u + tap / 3u + ${n}u) * 18u + localId.x * 2u + tap % 3u + ${t}u) * ${a}u + channel];`}).join(`
        `),p=r.map(e=>i.map((t,r)=>{let i=`weightBase${e}`,a=n.map(n=>`partial${e}${n} = fma(${s?`weights[${i} + ${r+n*u}u]`:`w${e}${r}`}, vec4<f16>(v${n}.${t}), partial${e}${n});`).join(`
        `);return s?a:`let w${e}${r} = weights[${i} + ${r}u];\n        ${a}`}).join(`
        `)).join(`
        `);return`
      for (var kBase = 0u; kBase < ${l}u; kBase += 8u) {
        ${r.flatMap(e=>n.map(t=>`var partial${e}${t} = vec4<f16>(0.0h);`)).join(`
        `)}
        for (var k = kBase; k < min(kBase + 8u, ${l}u); k++) {
          let tap = k / ${c}u;
          let channel = k % ${c}u;
          ${f}
          let weightBase0 = (k * 8u + outputBlock) * 4u + ${d}u;
          let weightBase1 = weightBase0 + 4u;
          ${p}
        }
        ${r.flatMap(e=>n.map(t=>`acc${e}${t} += vec4f(partial${e}${t});`)).join(`
        `)}
      }`},l=n.map(e=>`
    let p${e} = xy + vec2u(${e%2}u, ${Math.floor(e/2)}u);
    if (p${e}.x < params.outputWidth && p${e}.y < params.outputHeight) {
      let dst = (p${e}.y * params.outputWidth + p${e}.x) * 8u + outputBlock;
      ${r.map(t=>`outData[dst + ${t}u] = vec4<f16>(max(acc${t}${e}, vec4f(0.0)));`).join(`
      `)}
    }`).join(``);return`enable f16;
struct Params {
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  upWidth: u32, upHeight: u32, skipWidth: u32, skipHeight: u32,
}
@group(0) @binding(0) var<storage, read> upInput: array<vec4<f16>>;
@group(0) @binding(1) var<storage, read> skipInput: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(3) var<storage, read> bias: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> outData: array<vec4<f16>>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> upHalo: array<vec4<f16>, ${60*o}>;
var<workgroup> skipHalo: array<vec4<f16>, ${180*a}>;
@compute @workgroup_size(8, 4, 4)
fn main(@builtin(local_invocation_id) localId: vec3u, @builtin(local_invocation_index) localIndex: u32,
        @builtin(workgroup_id) groupId: vec3u) {
  let tile = groupId.xy * vec2u(16u, 8u);
  let xy = tile + localId.xy * 2u;
  let outputBlock = 2u * localId.z;
  ${s(!0)}
  ${s(!1)}
  workgroupBarrier();
  ${r.flatMap(e=>n.map(t=>`var acc${e}${t} = bias[outputBlock + ${e}u];`)).join(`
  `)}
  ${c(!0)}
  ${c(!1)}
  ${l}
}`}function ht(e,t,n,r){let{workgroupX:i,workgroupY:a,tileM:o,tileKBlocks:s}=A(n),c=t?`params.outputWidth`:`params.inputWidth`,l=t?`params.outputHeight`:`params.inputHeight`,u=n.addressMode===`base-offset`,d=r?r.blocks.map((e,t)=>`cachedBase${t}[load] = (${t===r.upsampled?`y / 2u`:`y`} * params.source${t}Width + ${t===r.upsampled?`x / 2u`:`x`}) * ${e}u;`).join(`
    `):`cachedBase0[load] = (y * params.inputWidth + x) * ${e}u;`,f=o*s/(i*a);return`
  ${u?`var cachedBase0: array<u32, ${f}>;
  ${r?`var cachedBase1: array<u32, ${f}>;`:``}`:`var cachedX: array<u32, ${f}>;
  var cachedY: array<u32, ${f}>;`}
  var cachedMask: array<u32, ${f}>;
  for (var load = 0u; load < ${f}u; load++) {
    let loadIndex = localLinear + load * ${i*a}u;
    let spatial = workgroupId.x * ${o}u + loadIndex / ${s}u;
    let x = spatial % params.outputWidth;
    let y = spatial / params.outputWidth;
    ${u?d:`cachedX[load] = x;
    cachedY[load] = y;`}
    let columns =
      select(0u, 0x049u, x > 0u && x - 1u < ${c}) |
      select(0u, 0x092u, x < ${c}) |
      select(0u, 0x124u, x + 1u < ${c});
    let rows =
      select(0u, 0x007u, y > 0u && y - 1u < ${l}) |
      select(0u, 0x038u, y < ${l}) |
      select(0u, 0x1c0u, y + 1u < ${l});
    cachedMask[load] = select(0u, columns & rows, spatial < spatialCount)${u&&r?` | ((x & 1u) << 9u) | ((y & 1u) << 10u)`:``};
  }
  var channelBlock = (localLinear % ${s}u) % ${e}u;
  var filterPosition = (localLinear % ${s}u) / ${e}u;
`}function gt(e,t){let{tileKBlocks:n}=A(t);return`
    channelBlock += ${n%e}u;
    let carry = channelBlock >= ${e}u;
    channelBlock -= select(0u, ${e}u, carry);
    filterPosition += ${Math.floor(n/e)}u + select(0u, 1u, carry);
`}function _t(e,t,n){let{workgroupX:r,workgroupY:i,tileM:a,tileKBlocks:o}=A(n);return`
    let inputBlock = channelBlock;
    let kernelY = filterPosition / 3u;
    let kernelX = filterPosition % 3u;
    for (var load = 0u; load < ${a*o/(r*i)}u; load++) {
      let loadIndex = localLinear + load * ${r*i}u;
      var value = ${e}(0.0);
      if (filterPosition < 9u && (cachedMask[load] & (1u << filterPosition)) != 0u) {
        ${n.addressMode===`base-offset`?``:`let inputX = i32(cachedX[load]) + i32(kernelX) - 1;
        let inputY = i32(cachedY[load]) + i32(kernelY) - 1;`}
        ${t}
      }
      inputTile[${Ge(`loadIndex`,n)}] = value;
    }
`}function vt(e,t,n,r,i,a){let{workgroupX:o,workgroupY:s,rowsPerThread:c,tileM:l,tileNBlocks:u,tileKBlocks:d}=A(a),{addressMode:f,weightLayout:p}=a,m=N(e),h=N(t),g=ot(e,a,!1),_=ot(e,a,!0),v=g?`vec2<u32>`:m,y=_?`vec2<u32>`:m,b=F(I(`acc`,n),t),x=o*s,S=l*d,C=d*u*4;return`${P(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, read> inputData: array<${v}>;
@group(0) @binding(1) var<storage, read> weights: array<${y}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${h}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${m}, ${j(a).input}>;
var<workgroup> weightTile: array<${m}, ${j(a).weights}>;

@compute @workgroup_size(${o}, ${s}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${l}u +
    localId.y * ${c}u;
  let outputBlock =
    workgroupId.y * ${u}u + localId.x;
  let spatialCount = params.outputWidth * params.outputHeight;
  var acc: array<vec4<f32>, ${c}>;
  if (outputBlock < ${i}u) {
    for (var row = 0u; row < ${c}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${o}u + localId.x;
  ${f===`analytic`?``:ht(r,!1,a)}
  let totalK = ${r*9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${d}u) {
    ${f===`analytic`?`
    for (
      var loadIndex = localLinear;
      loadIndex < ${S}u;
      loadIndex += ${x}u
    ) {
      let tileSpatial = loadIndex / ${d}u;
      let tileK = loadIndex % ${d}u;
      let inputSpatialIndex =
        workgroupId.x * ${l}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${m}(0.0);
      if (inputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = inputSpatialIndex / params.outputWidth;
        let outputX = inputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${r}u;
        let kernelIndex = kIndex / ${r}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.inputHeight) &&
          inputX >= 0 && inputX < i32(params.inputWidth)
        ) {
          let inputIndex =
            (u32(inputY) * params.inputWidth + u32(inputX)) *
            ${r}u + inputBlock;
          value = ${st(`inputData[inputIndex]`,g)};
        }
      }
      inputTile[${Ge(`loadIndex`,a)}] = value;
    }
    `:_t(m,`
        ${f===`base-offset`?`let offset = (i32(kernelY) - 1) * i32(params.inputWidth) + i32(kernelX) - 1;
        let inputIndex = cachedBase0[load] + u32(offset * ${r}) + inputBlock;`:`let inputIndex = (u32(inputY) * params.inputWidth + u32(inputX)) *
          ${r}u + inputBlock;`}
        value = ${st(`inputData[inputIndex]`,g)};
    `,a)}

    for (
      var loadIndex = localLinear;
      loadIndex < ${C}u;
      loadIndex += ${x}u
    ) {
      let tileK = loadIndex / ${u*4}u;
      let outputRemainder = loadIndex % ${u*4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${u}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${m}(0.0);
      if (loadedOutputBlock < ${i}u && kIndex < totalK) {
        ${p===`k-major`?`
        let weightIndex = (kIndex * ${i}u + loadedOutputBlock) * 4u + outputLane;
        `:f===`analytic`?`
        let inputBlock = kIndex % ${r}u;
        let kernelIndex = kIndex / ${r}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${r}u + inputBlock) * 4u + outputLane);
        `:`
        let weightIndex = (loadedOutputBlock * ${r*9}u + kIndex) * 4u + outputLane;
        `}
        value = ${st(`weights[weightIndex]`,_)};
      }
      weightTile[${Ke(`loadIndex`,a)}] = value;
    }

    workgroupBarrier();
    ${ct(e,a)}
    workgroupBarrier();
    ${f===`analytic`?``:gt(r,a)}
  }

  if (outputBlock < ${i}u) {
    for (var row = 0u; row < ${c}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = spatialIndex * ${i}u + outputBlock;
        outputData[outputIndex] = ${b.replaceAll(`acc`,`acc[row]`)};
      }
    }
  }
}
`}function yt(e,t,n,r){let i=N(e),a=I(`acc`,t);return`${P(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, read> inputData: array<${i}>;
@group(0) @binding(1) var<storage, read> weights: array<${i}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${i}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${r}u) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let centerY = gid.y * 2u + py;
    if (centerY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let centerX = gid.x * 2u + px;
      if (centerX >= params.inputWidth) { continue; }
      var acc = bias[gid.z];
      for (var ky = 0u; ky < 3u; ky++) {
        let inputY = i32(centerY) + i32(ky) - 1;
        if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
        for (var kx = 0u; kx < 3u; kx++) {
          let inputX = i32(centerX) + i32(kx) - 1;
          if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
          let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${n}u;
          for (var inputBlock = 0u; inputBlock < ${n}u; inputBlock++) {
            ${it(`inputData[pixelBase + inputBlock]`,`((((gid.z * 3u + ky) * 3u + kx) * ${n}u + inputBlock) * 4u)`,e)}
          }
        }
      }
      pooled = max(pooled, ${a});
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${r}u + gid.z;
  outputData[outputIndex] = ${F(`pooled`,e)};
}
`}function bt(e,t,n){let r=N(e);return`${P(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, read> inputData: array<${r}>;
@group(0) @binding(1) var<storage, read_write> outputData: array<${r}>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(global_invocation_id) gid: vec3<u32>${n?`,
  @builtin(num_workgroups) groupCount: vec3<u32>`:``}
) {
  ${n?`let linearX = gid.x + gid.z * groupCount.x * 8u;
  let outputBlock = linearX % ${t}u;
  let outputX = linearX / ${t}u;`:`let outputBlock = gid.z;
  let outputX = gid.x;`}
  if (
    outputX >= params.outputWidth ||
    gid.y >= params.outputHeight ||
    outputBlock >= ${t}u
  ) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let inputY = gid.y * 2u + py;
    if (inputY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let inputX = outputX * 2u + px;
      if (inputX >= params.inputWidth) { continue; }
      let inputIndex =
        (inputY * params.inputWidth + inputX) * ${t}u + outputBlock;
      pooled = max(pooled, vec4<f32>(inputData[inputIndex]));
    }
  }
  let outputIndex =
    (gid.y * params.outputWidth + outputX) * ${t}u + outputBlock;
  outputData[outputIndex] = ${F(`pooled`,e)};
}
`}function xt(e,t,n,r,i,a,o){let{workgroupX:s,workgroupY:c,rowsPerThread:l,tileM:u,tileNBlocks:d,tileKBlocks:f}=A(o),{addressMode:p,weightLayout:m}=o,h=N(e),g=N(t),_=ot(e,o,!1),v=ot(e,o,!0),y=_?`vec2<u32>`:h,b=v?`vec2<u32>`:h,x=r[0]+r[1],S=F(I(`acc[row]`,n),t),C=s*c,w=u*f,T=f*d*4,E=(e,t)=>`
          {
            let sourceBlock = ${t};
            ${p===`base-offset`?`let dx = ${e===i?`(i32((cachedMask[load] >> 9u) & 1u) + i32(kernelX) - 1) >> 1u`:`i32(kernelX) - 1`};
            let dy = ${e===i?`(i32((cachedMask[load] >> 10u) & 1u) + i32(kernelY) - 1) >> 1u`:`i32(kernelY) - 1`};
            let offset = (dy * i32(params.source${e}Width) + dx) * ${r[e]};
            let sourceIndex = cachedBase${e}[load] + u32(offset) + sourceBlock;`:`let sourceX = ${e===i?`u32(inputX) / 2u`:`u32(inputX)`};
            let sourceY = ${e===i?`u32(inputY) / 2u`:`u32(inputY)`};
            let sourceIndex =
              (sourceY * params.source${e}Width + sourceX) *
              ${r[e]}u + sourceBlock;`}
            value = ${st(`input${e}[sourceIndex]`,_)};
          }`;return`${P(e)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, read> input0: array<${y}>;
@group(0) @binding(1) var<storage, read> input1: array<${y}>;
@group(0) @binding(2) var<storage, read> weights: array<${b}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${g}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${h}, ${j(o).input}>;
var<workgroup> weightTile: array<${h}, ${j(o).weights}>;

@compute @workgroup_size(${s}, ${c}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${u}u +
    localId.y * ${l}u;
  let outputBlock =
    workgroupId.y * ${d}u + localId.x;
  let spatialCount = params.outputWidth * params.outputHeight;
  var acc: array<vec4<f32>, ${l}>;
  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${l}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${s}u + localId.x;
  ${p===`analytic`?``:ht(x,!0,o,{blocks:r,upsampled:i})}
  let totalK = ${x*9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${f}u) {
    ${p===`analytic`?`
    for (
      var loadIndex = localLinear;
      loadIndex < ${w}u;
      loadIndex += ${C}u
    ) {
      let tileSpatial = loadIndex / ${f}u;
      let tileK = loadIndex % ${f}u;
      let outputSpatialIndex =
        workgroupId.x * ${u}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${h}(0.0);
      if (outputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = outputSpatialIndex / params.outputWidth;
        let outputX = outputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${x}u;
        let kernelIndex = kIndex / ${x}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.outputHeight) &&
          inputX >= 0 && inputX < i32(params.outputWidth)
        ) {
          if (inputBlock < ${r[0]}u) {
            ${E(0,`inputBlock`)}
          } else {
            ${E(1,`inputBlock - ${r[0]}u`)}
          }
        }
      }
      inputTile[${Ge(`loadIndex`,o)}] = value;
    }
    `:o.decoderLoad===`source-first`?`
    if (channelBlock < ${r[0]}u) {
      ${_t(h,E(0,`inputBlock`),o)}
    } else {
      ${_t(h,E(1,`inputBlock - ${r[0]}u`),o)}
    }
    `:_t(h,`
        if (inputBlock < ${r[0]}u) {
          ${E(0,`inputBlock`)}
        } else {
          ${E(1,`inputBlock - ${r[0]}u`)}
        }
    `,o)}

    for (
      var loadIndex = localLinear;
      loadIndex < ${T}u;
      loadIndex += ${C}u
    ) {
      let tileK = loadIndex / ${d*4}u;
      let outputRemainder = loadIndex % ${d*4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${d}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${h}(0.0);
      if (loadedOutputBlock < ${a}u && kIndex < totalK) {
        ${m===`k-major`?`
        let weightIndex = (kIndex * ${a}u + loadedOutputBlock) * 4u + outputLane;
        `:p===`analytic`?`
        let inputBlock = kIndex % ${x}u;
        let kernelIndex = kIndex / ${x}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${x}u + inputBlock) * 4u + outputLane);
        `:`
        let weightIndex = (loadedOutputBlock * ${x*9}u + kIndex) * 4u + outputLane;
        `}
        value = ${st(`weights[weightIndex]`,v)};
      }
      weightTile[${Ke(`loadIndex`,o)}] = value;
    }

    workgroupBarrier();
    ${ct(e,o)}
    workgroupBarrier();
    ${p===`analytic`?``:gt(x,o)}
  }

  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${l}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = spatialIndex * ${a}u + outputBlock;
        outputData[outputIndex] = ${S};
      }
    }
  }
}
`}function St(e,t,n,r,i,a,o){let{workgroupX:s,workgroupY:c,rowsPerThread:l,tileM:u,tileNBlocks:d,tileKBlocks:f}=A(o),p=s*c,m=u*f/p,h=N(e),g=ot(e,o,!1),_=ot(e,o,!0),v=r[i],y=1-i;r[y];let b=(t,n)=>{let i=r[t],s=n?4:9,c=n?`phase * ${4*v*a*4}u`:`${Ft*v*a*4}u`,l=n?`(i32(tap / 2u) + i32(phaseY) - 1) * i32(params.source${t}Width) + i32(tap % 2u) + i32(phaseX) - 1`:`(i32(tap / 3u) - 1) * i32(params.source${t}Width) + i32(tap % 3u) - 1`;return`
  for (var kBase = 0u; kBase < ${s*i}u; kBase += ${f}u) {
    let inputK = kBase + localLinear % ${f}u;
    let tap = inputK / ${i}u;
    let channel = inputK % ${i}u;
    for (var load = 0u; load < ${m}u; load++) {
      let i = localLinear + load * ${p}u;
      var value = ${h}(0.0);
      if (tap < ${s}u && (mask${t}[load] & (1u << tap)) != 0u) {
        let offset = ${l};
        let index = u32(base${t}[load] + offset) * ${i}u + channel;
        value = ${st(`input${t}[index]`,g)};
      }
      inputTile[${Ge(`i`,o)}] = value;
    }
    for (var i = localLinear; i < ${f*d*4}u; i += ${p}u) {
      let k = kBase + i / ${d*4}u;
      let outputBlock = workgroupId.y * ${d}u + (i % ${d*4}u) / 4u;
      var value = ${h}(0.0);
      if (k < ${s*i}u && outputBlock < ${a}u) {
        let index = ${c} + (k * ${a}u + outputBlock) * 4u + i % 4u;
        value = ${st(`weights[index]`,_)};
      }
      weightTile[${Ke(`i`,o)}] = value;
    }
    workgroupBarrier();
    ${ct(e,o)}
    workgroupBarrier();
  }`},x=(e,t)=>{let n=t?4:9,r=t?2:3;return`
    let x${e} = i32(${t?`x`:`x * 2u + phaseX`});
    let y${e} = i32(${t?`y`:`y * 2u + phaseY`});
    base${e}[load] = y${e} * i32(params.source${e}Width) + x${e};
    var bits${e} = 0u;
    for (var tap = 0u; tap < ${n}u; tap++) {
      let sx = x${e} + i32(tap % ${r}u) ${t?`+ i32(phaseX)`:``} - 1;
      let sy = y${e} + i32(tap / ${r}u) ${t?`+ i32(phaseY)`:``} - 1;
      if (valid && sx >= 0 && sy >= 0 && sx < i32(params.source${e}Width) && sy < i32(params.source${e}Height)) {
        bits${e} |= 1u << tap;
      }
    }
    mask${e}[load] = bits${e};`};return`${P(e)}
struct Params {
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  source0Width: u32, source0Height: u32, source1Width: u32, source1Height: u32,
}
@group(0) @binding(0) var<storage, read> input0: array<${g?`vec2<u32>`:h}>;
@group(0) @binding(1) var<storage, read> input1: array<${g?`vec2<u32>`:h}>;
@group(0) @binding(2) var<storage, read> weights: array<${_?`vec2<u32>`:h}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${N(t)}>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> inputTile: array<${h}, ${j(o).input}>;
var<workgroup> weightTile: array<${h}, ${j(o).weights}>;

@compute @workgroup_size(${s}, ${c}, 1)
fn main(@builtin(local_invocation_id) localId: vec3<u32>, @builtin(workgroup_id) workgroupId: vec3<u32>) {
  let phase = workgroupId.z;
  let phaseX = phase & 1u;
  let phaseY = phase >> 1u;
  let phaseWidth = (params.outputWidth + 1u) / 2u;
  let localLinear = localId.y * ${s}u + localId.x;
  let outputBlock = workgroupId.y * ${d}u + localId.x;
  var acc: array<vec4<f32>, ${l}>;
  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${l}u; row++) { acc[row] = bias[outputBlock]; }
  }
  var base0: array<i32, ${m}>;
  var base1: array<i32, ${m}>;
  var mask0: array<u32, ${m}>;
  var mask1: array<u32, ${m}>;
  for (var load = 0u; load < ${m}u; load++) {
    let spatial = workgroupId.x * ${u}u + (localLinear + load * ${p}u) / ${f}u;
    let x = spatial % phaseWidth;
    let y = spatial / phaseWidth;
    let valid = x * 2u + phaseX < params.outputWidth && y * 2u + phaseY < params.outputHeight;
    ${x(i,!0)}
    ${x(y,!1)}
  }
  ${b(i,!0)}
  ${b(y,!1)}
  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${l}u; row++) {
      let spatial = workgroupId.x * ${u}u + localId.y * ${l}u + row;
      let x = (spatial % phaseWidth) * 2u + phaseX;
      let y = (spatial / phaseWidth) * 2u + phaseY;
      if (x < params.outputWidth && y < params.outputHeight) {
        outputData[(y * params.outputWidth + x) * ${a}u + outputBlock] = ${F(I(`acc[row]`,n),t)};
      }
    }
  }
}
`}function Ct(e,t,n,r,i,a){let o=N(e),s=N(t),c=r[0]+r[1],l=(t,n)=>{let a=t===i;return`
      {
        let sourceX = ${a?`u32(inputX) / 2u`:`u32(inputX)`};
        let sourceY = ${a?`u32(inputY) / 2u`:`u32(inputY)`};
        let sourcePixelBase = (sourceY * params.source${t}Width + sourceX) * ${r[t]}u;
        for (var sourceBlock = 0u; sourceBlock < ${r[t]}u; sourceBlock++) {
          let inputBlock = ${n}u + sourceBlock;
          ${it(`input${t}[sourcePixelBase + sourceBlock]`,`((((gid.z * 3u + ky) * 3u + kx) * ${c}u + inputBlock) * 4u)`,e)}
        }
      }
`},u=F(I(`acc`,n),t);return`${P(e)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, read> input0: array<${o}>;
@group(0) @binding(1) var<storage, read> input1: array<${o}>;
@group(0) @binding(2) var<storage, read> weights: array<${o}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${s}>;
@group(0) @binding(5) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${a}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.outputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.outputWidth)) { continue; }
      ${l(0,0)}
      ${l(1,r[0])}
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${a}u + gid.z;
  outputData[outputIndex] = ${u};
}
`}function wt(e,t,n,r,i,a){let o=N(e),s=N(t),c=r[0]+r[1],l=100*c,u=F(I(`acc`,n),t),d=(e,t)=>`
      let sourceBlock = ${t};
      let sourceIndex =
        (${e===i?`u32(inputY) / 2u`:`u32(inputY)`} * params.source${e}Width + ${e===i?`u32(inputX) / 2u`:`u32(inputX)`}) *
        ${r[e]}u + sourceBlock;
      value = input${e}[sourceIndex];`;return`${P(e)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, read> input0: array<${o}>;
@group(0) @binding(1) var<storage, read> input1: array<${o}>;
@group(0) @binding(2) var<storage, read> weights: array<${o}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${s}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputPatch: array<${o}, ${l}>;

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * 8u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${l}u;
    loadIndex += 64u
  ) {
    let patchPixel = loadIndex / ${c}u;
    let inputBlock = loadIndex % ${c}u;
    let patchX = patchPixel % 10u;
    let patchY = patchPixel / 10u;
    let inputX =
      i32(workgroupId.x * 8u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * 8u + patchY) - 1;
    var value = ${o}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.outputWidth) &&
      inputY >= 0 && inputY < i32(params.outputHeight)
    ) {
      if (inputBlock < ${r[0]}u) {
        ${d(0,`inputBlock`)}
      } else {
        ${d(1,`inputBlock - ${r[0]}u`)}
      }
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * 8u + localId.x;
  let outputY =
    workgroupId.y * 8u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${a}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * 10u + localId.x + kx) *
        ${c}u;
      for (var inputBlock = 0u; inputBlock < ${c}u; inputBlock++) {
        ${it(`inputPatch[patchBase + inputBlock]`,`((((outputBlock * 3u + ky) * 3u + kx) * ${c}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${a}u + outputBlock;
  outputData[outputIndex] = ${u};
}
`}function Tt(e,t){let n=N(e),r=Array.from({length:t},(e,t)=>`@group(0) @binding(${t}) var<storage, read> input${t}: array<vec4<f32>>;`).join(`
`),i=Array.from({length:t},(e,t)=>{let n=t*3;return`if (channel < ${n+3}u) { return input${t}[pixel][channel - ${n}u]; }`}).join(`
  `),a=t,o=t+1;return`${P(e)}
struct Params {
  width: u32,
  height: u32,
  outputBlocks: u32,
  inputChannels: u32,
}
${r}
@group(0) @binding(${a}) var<storage, read_write> outputData: array<${n}>;
@group(0) @binding(${o}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${i}
  return 0.0;
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.outputBlocks) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let firstChannel = gid.z * 4u;
  let value = vec4<f32>(
    readChannel(pixel, firstChannel),
    readChannel(pixel, firstChannel + 1u),
    readChannel(pixel, firstChannel + 2u),
    readChannel(pixel, firstChannel + 3u)
  );
  outputData[pixel * params.outputBlocks + gid.z] = ${F(`value`,e)};
}
`}function Et(e,t=`f32`){let n=e.features.has(`chromium-experimental-subgroup-matrix`)?`tint`:e.features.has(`wgpu-cooperative-matrix`)?`naga`:void 0;if(!n||!e.features.has(`subgroups`))return;let r=e.adapterInfo,i=r?.subgroupMaxSize??0;if(!r||!i||r.subgroupMinSize!==i)return;let a=t===`f16`?[[`f16`,`f16`],[`f16`,`f32`],[`f32`,`f32`]]:[[`f16`,`f32`],[`f32`,`f32`],[`f16`,`f16`]],o=e.features.has(`shader-f16`);for(let[e,t]of a)if(o||e!==`f16`&&t!==`f16`){for(let a of[8,16])if(r.subgroupMatrixConfigs?.find(n=>n.componentType===e&&n.resultComponentType===t&&n.M===a&&n.N===a&&n.K===a))return{componentType:e,resultType:t,size:a,subgroupSize:i,dialect:n}}}function Dt(e,t){return t.outputFragments??2}function Ot(e,t,n,r){let i=e.componentType===`f16`?2:4,a=e.resultType===`f16`?2:4,o=e.size,s=340*o,c=n?16:9;return i*(r?2:1)*(s+c*o*o*t)+a*4*32*o}function kt(e){let t=e.size,n=e.dialect===`naga`,r=(e,r,i)=>n?`coop_mat${t}x${t}<${e}, ${i}>`:`subgroup_matrix_${r}<${e}, ${t}, ${t}>`,i=r(e.resultType,`result`,`C`);return{left:r(e.componentType,`left`,`A`),right:r(e.componentType,`right`,`B`),result:i,load:(e,t,r,i)=>n?`coopLoadT<${e}>(&${t}[${r}], ${i})`:`subgroupMatrixLoad<${e}, row_major>(&${t}, ${r}, ${i})`,store:(e,t,r,i)=>n?`coopStoreT(${r}, &${e}[${t}], ${i});`:`subgroupMatrixStore<row_major>(&${e}, ${t}, ${r}, ${i});`,multiplyAdd:n?`coopMultiplyAdd`:`subgroupMatrixMultiplyAccumulate`,declare:e=>n?`var ${e}: ${i};`:`var ${e} = ${i}();`,extensions:n?`enable wgpu_cooperative_matrix;`:`enable subgroups;
enable chromium_experimental_subgroup_matrix;
diagnostic(off, chromium_experimental.subgroup_matrix_uniformity);`}}function At(e,t,n,r,i,a,o){let s=(e,t,n)=>`{
        let staged = vec4<${a}>(${t});
        let base = ${n} + i * 4u;
        ${e.array}[base] = staged.x;
        ${e.array}[base + 1u] = staged.y;
        ${e.array}[base + 2u] = staged.z;
        ${e.array}[base + 3u] = staged.w;
      }`,c=e=>t.map(t=>`
    for (var batch = 0u; batch < ${Math.ceil(t.vectors/r)}u; batch++) {
      let i = localIndex + batch * ${r}u;
      if (i < ${t.vectors}u) {
        var value = ${i}(0.0);
        ${t.read}
        ${s(t,`value`,e(t))}
      }
    }`).join(``),l=e=>t.map(t=>`let ${t.array}Base = ${e} * ${(t.stride??t.vectors)*4}u;`).join(`
    `);if(!o||e<2)return`
  for (var chunk = 0u; chunk < ${e}u; chunk++) {
    let stageChunk = chunk;
    ${l(`0u`)}
    ${c(e=>`${e.array}Base`)}
    workgroupBarrier();
    ${n}
    workgroupBarrier();
  }`;let u=t.map(e=>Math.ceil(e.vectors/r)),d=t.map((e,t)=>Array.from({length:u[t]},(n,a)=>`
      {
        let i = localIndex + ${a*r}u;
        var value = ${i}(0.0);
        if (i < ${e.vectors}u) {
          ${e.read}
        }
        prefetch${t}_${a} = value;
      }`).join(``)).join(``),f=t.map((e,t)=>Array.from({length:u[t]},(e,n)=>`var prefetch${t}_${n} = ${i}(0.0);`).join(`
    `)).join(`
    `),p=t.map((e,t)=>Array.from({length:u[t]},(n,i)=>`
      {
        let i = localIndex + ${i*r}u;
        if (i < ${e.vectors}u) ${s(e,`prefetch${t}_${i}`,`next * ${(e.stride??e.vectors)*4}u`)}
      }`).join(``)).join(``);return`
  {
    let stageChunk = 0u;
    ${c(()=>`0u`)}
  }
  workgroupBarrier();
  for (var chunk = 0u; chunk < ${e}u; chunk++) {
    let buffer = chunk & 1u;
    let next = 1u - buffer;
    ${l(`buffer`)}
    ${f}
    if (chunk + 1u < ${e}u) {
      let stageChunk = chunk + 1u;
      ${d}
    }
    ${n}
    if (chunk + 1u < ${e}u) {
      ${p}
    }
    workgroupBarrier();
  }`}function jt(e,t){return e.dialect===`naga`?Array.from({length:9},(e,n)=>`{ let tap = ${n}u; ${t} }`).join(`
`):`for (var tap = 0u; tap < 9u; tap++) { ${t} }`}function Mt(e,t,n,r,i,a,o,s,c,l=!1){let u=a.size,d=a.componentType,f=a.resultType,p=s?2:1,m=u/4,h=Math.ceil(r/m),g=o*u,_=32/u,v=4*a.subgroupSize,y=N(e),b=N(t),{left:x,right:S,load:C,store:w,multiplyAdd:T,declare:E,extensions:ee}=kt(a),te=[];for(let e=0;e<2;e++)for(let t=0;t<_;t++)for(let n=0;n<o;n++)te.push(`acc${e}_${t}_${n}`);let ne=te.map(E).join(`
  `),D=Array.from({length:o},(e,t)=>`let b${t} = ${C(S,`weightTile`,`weightTileBase + tap * ${u*g}u + ${t*u}u`,`${g}u`)};`).join(`
      `),re=[];for(let e=0;e<2;e++)for(let t=0;t<_;t++)re.push(`{
        let a = ${C(x,`inputTile`,`inputTileBase + ((rowBase + ${e}u + ky) * 34u + ${t*u}u + kx) * ${u}u`,`${u}u`)};
        ${Array.from({length:o},(n,r)=>`acc${e}_${t}_${r} = ${T}(a, b${r}, acc${e}_${t}_${r});`).join(`
        `)}
      }`);let ie=jt(a,`let ky = tap / 3u;
      let kx = tap % 3u;
      ${D}
      ${re.join(`
      `)}`),ae=[];if(l)for(let e=0;e<o;e++)ae.push(`{
    var pooled = vec4<f32>(-3.402823e38);
    let pixel = lane / ${m}u;
    let outputBlock = blockBase + ${e*m}u + lane % ${m}u;
    ${Array.from({length:2},(t,n)=>`
    ${Array.from({length:_},(t,r)=>w(`resultTile`,`resultBase + ${r*u*u}u`,`acc${n}_${r}_${e}`,`${u}u`)).join(`
    `)}
    workgroupBarrier();
    {
      let base = resultBase + pixel * ${u*2}u + (lane % ${m}u) * 4u;
      let first = vec4<f32>(resultTile[base], resultTile[base + 1u], resultTile[base + 2u], resultTile[base + 3u]);
      let second = vec4<f32>(resultTile[base + ${u}u], resultTile[base + ${u+1}u], resultTile[base + ${u+2}u], resultTile[base + ${u+3}u]);
      if (tileY + rowBase + ${n}u < params.inputHeight) {
        pooled = max(pooled, first);
        if (tileX + pixel * 2u + 1u < params.inputWidth) { pooled = max(pooled, second); }
      }
    }
    workgroupBarrier();`).join(`
    `)}
    let outputX = tileX / 2u + pixel;
    let outputY = (tileY + rowBase) / 2u;
    if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${i}u) {
      let acc = pooled + bias[outputBlock];
      outputData[(outputY * params.outputWidth + outputX) * ${i}u + outputBlock] = ${F(I(`acc`,n),t)};
    }
  }`);else for(let e=0;e<2;e++)for(let r=0;r<o;r++)ae.push(`{
    ${Array.from({length:_},(t,n)=>w(`resultTile`,`resultBase + ${n*u*u}u`,`acc${e}_${n}_${r}`,`${u}u`)).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + rowBase + ${e}u;
    for (var e = lane; e < ${32*m}u; e += ${a.subgroupSize}u) {
      let pixel = e / ${m}u;
      let outputX = tileX + pixel;
      let outputBlock = blockBase + ${r*m}u + e % ${m}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${i}u) {
        let base = resultBase + pixel * ${u}u + (e % ${m}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${i}u + outputBlock] = ${F(I(`acc`,n),t)};
      }
    }
    workgroupBarrier();
  }`);let oe=c?(()=>{let[e,t]=c.sourceBlocks,n=e=>e===c.upsampledSource?`min(u32(inputY) / 2u, params.source${e}Height - 1u) * params.source${e}Width + min(u32(inputX) / 2u, params.source${e}Width - 1u)`:`u32(inputY) * params.source${e}Width + u32(inputX)`;return`if (block < ${e}u) {
          value = input0[(${n(0)}) * ${e}u + block];
        } else {
          value = input1[(${n(1)}) * ${t}u + block - ${e}u];
        }`})():`value = inputData[(u32(inputY) * params.inputWidth + u32(inputX)) * ${r}u + block];`,se=c?`struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, read> input0: array<${y}>;
@group(0) @binding(1) var<storage, read> input1: array<${y}>;
@group(0) @binding(2) var<storage, read> weights: array<${y}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${b}>;
@group(0) @binding(5) var<uniform> params: Params;`:`struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, read> inputData: array<${y}>;
@group(0) @binding(1) var<storage, read> weights: array<${y}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${b}>;
@group(0) @binding(4) var<uniform> params: Params;`,ce=c?`params.outputWidth`:`params.inputWidth`,le=c?`params.outputHeight`:`params.inputHeight`;return`${e===`fp16`||t===`fp16`||d===`f16`||f===`f16`?`enable f16;
`:``}${ee}
${se}

var<workgroup> inputTile: array<${d}, ${p*10*34*u}>;
var<workgroup> weightTile: array<${d}, ${p*9*u*g}>;
var<workgroup> resultTile: array<${f}, ${128*u}>;

@compute @workgroup_size(${v})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * 32u;
  let tileY = workgroupId.y * 8u;
  let blockBase = workgroupId.z * ${g/4}u;
  let rowBase = subgroup * 2u;
  let resultBase = subgroup * ${32*u}u;
  ${ne}

  ${At(h,[{array:`inputTile`,vectors:340*m,read:`let pixel = i / ${m}u;
      let block = stageChunk * ${m}u + i % ${m}u;
      let inputX = i32(tileX + pixel % 34u) - 1;
      let inputY = i32(tileY + pixel / 34u) - 1;
      if (block < ${r}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(${ce}) && inputY < i32(${le})) {
        ${oe}
      }`},{array:`weightTile`,vectors:9*u*g/4,read:`let quad = i % ${g/4}u;
      let row = i / ${g/4}u;
      let tap = row / ${u}u;
      let inputChannel = stageChunk * ${u}u + row % ${u}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${r*4}u && outputBlock < ${i}u) {
        value = weights[((tap * ${r}u + inputChannel / 4u) * ${i}u + outputBlock) * 4u + inputChannel % 4u];
      }`}],ie,v,y,d,s)}

  ${ae.join(`
  `)}
}
`}const Nt=[[-1,0],[0,1]],Pt=[[[0],[1,2]],[[0,1],[2]]],Ft=16;function It(e,t,n,r,i,a){let o=M(n.outputChannels),s=i[a],c=i[1-a],l=a===0?0:i[0]*4,u=a===0?i[0]*4:0,d=16*s*o*16,f=new Float32Array(d+9*c*o*16),p=et(n.weight),m=(e,t,r,i)=>e<n.outputChannels&&t<n.inputChannels?p[((e*n.inputChannels+t)*3+r)*3+i]:0;for(let e=0;e<o*4;e++){let t=e>>2,n=e&3;for(let r=0;r<s*4;r++)for(let i=0;i<4;i++)for(let a=0;a<4;a++){let c=0;for(let t of Pt[i>>1][a>>1])for(let n of Pt[i&1][a&1])c+=m(e,l+r,t,n);let u=((i*4+a)*s+(r>>2))*o+t;f[u*16+(r&3)*4+n]=c}for(let r=0;r<c*4;r++)for(let i=0;i<9;i++){let a=(i*c+(r>>2))*o+t;f[d+a*16+(r&3)*4+n]=m(e,u+r,i/3|0,i%3)}}let h;if(r===`fp16`){let e=new Uint16Array(f.length);for(let t=0;t<f.length;t++)e[t]=Qe(f[t]);h=new Uint8Array(e.buffer)}else h=new Uint8Array(f.buffer);let g=new Float32Array(o*4);g.set(et(n.bias));let _=tt(e,`oidn/${t}/weights/${r}/subpixel`,h,k.STORAGE);try{return{weights:_,weightLayout:`k-major`,bias:tt(e,`oidn/${t}/bias`,new Uint8Array(g.buffer),k.STORAGE)}}catch(e){throw _.destroy(),e}}function Lt(e,t,n,r,i,a,o,s,c){let l=i.size,u=c?2:1,d=i.componentType,f=i.resultType,p=l/4,m=o[s],h=o[1-s],g=Math.ceil(m/p),_=Math.ceil(h/p),v=a*l,y=16/l,b=4*i.subgroupSize,x=N(e),S=N(t),{left:C,right:w,load:T,store:E,multiplyAdd:ee,declare:te,extensions:ne}=kt(i),D=(e,t,n)=>`acc${e}_${t}_${n}`,re=[];for(let e=0;e<4;e++)for(let t=0;t<y;t++)for(let n=0;n<a;n++)re.push(te(D(e,t,n)));let ie=(e,t)=>{let n=[];for(let r=0;r<4;r++)for(let i=0;i<y;i++)n.push(`{
        let a = ${T(C,`inputTile`,`inputTileBase + ${e(r,i)}`,t)};
        ${Array.from({length:a},(e,t)=>`${D(r,i,t)} = ${ee}(a, b${t}, ${D(r,i,t)});`).join(`
        `)}
      }`);return n.join(`
      `)},ae=e=>Array.from({length:a},(t,n)=>`let b${n} = ${T(w,`weightTile`,`weightTileBase + ${e} * ${l*v}u + ${n*l}u`,`${v}u`)};`).join(`
      `),oe=(e,t,n)=>`(${n} * params.source${e}Width + ${t}) * ${o[e]}u`,se=340*p,ce=16*l*v/4,le=(e,t,n)=>({array:`weightTile`,vectors:e*l*v/4,stride:ce,read:`let quad = i % ${v/4}u;
      let row = i / ${v/4}u;
      let matrix = row / ${l}u;
      let inputChannel = stageChunk * ${l}u + row % ${l}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${t*4}u && outputBlock < ${r}u) {
        value = weights[${n}u + ((matrix * ${t}u + inputChannel / 4u) * ${r}u + outputBlock) * 4u + inputChannel % 4u];
      }`}),ue=(e,t,n)=>({array:`inputTile`,vectors:e*t*p,stride:se,read:`let pixel = i / ${p}u;
      let block = stageChunk * ${p}u + i % ${p}u;
      ${n}`}),de=`let inputX = i32(tileX / 2u + pixel % 18u) - 1;
      let inputY = i32(tileY / 2u + pixel / 18u) - 1;
      if (block < ${m}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.source${s}Width) && inputY < i32(params.source${s}Height)) {
        value = input${s}[${oe(s,`u32(inputX)`,`u32(inputY)`)} + block];
      }`,fe=1-s,pe=`let inputX = i32(tileX + pixel % 34u) - 1;
      let inputY = i32(tileY + pixel / 34u) - 1;
      if (block < ${h}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.outputWidth) && inputY < i32(params.outputHeight)) {
        value = input${fe}[${oe(fe,`u32(inputX)`,`u32(inputY)`)} + block];
      }`,me=[];for(let e=0;e<2;e++)for(let t=0;t<2;t++)me.push(`{
      let matrix = phase * 4u + ${e*2+t}u;
      let offsetY = select(${Nt[0][e]+1}u, ${Nt[1][e]+1}u, phaseY == 1u);
      let offsetX = select(${Nt[0][t]+1}u, ${Nt[1][t]+1}u, phaseX == 1u);
      ${ae(`matrix`)}
      ${ie((e,t)=>`((${e}u + offsetY) * 18u + ${t*l}u + offsetX) * ${l}u`,`${l}u`)}
    }`);let he=jt(i,`let ky = tap / 3u;
      let kx = tap % 3u;
      ${ae(`tap`)}
      ${ie((e,t)=>`((phaseY + ${e*2}u + ky) * 34u + phaseX + kx + ${t*l*2}u) * ${l}u`,`${l*2}u`)}`),ge=[];for(let e=0;e<4;e++)for(let o=0;o<a;o++)ge.push(`{
    ${Array.from({length:y},(t,n)=>E(`resultTile`,`resultBase + ${n*l*l}u`,D(e,n,o),`${l}u`)).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + phaseY + ${e*2}u;
    for (var e = lane; e < ${16*p}u; e += ${i.subgroupSize}u) {
      let pixel = e / ${p}u;
      let outputX = tileX + phaseX + pixel * 2u;
      let outputBlock = blockBase + ${o*p}u + e % ${p}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${r}u) {
        let base = resultBase + pixel * ${l}u + (e % ${p}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${r}u + outputBlock] = ${F(I(`acc`,n),t)};
      }
    }
    workgroupBarrier();
  }`);return`${e===`fp16`||t===`fp16`||d===`f16`||f===`f16`?`enable f16;
`:``}${ne}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, read> input0: array<${x}>;
@group(0) @binding(1) var<storage, read> input1: array<${x}>;
@group(0) @binding(2) var<storage, read> weights: array<${x}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${S}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${d}, ${u*se*4}>;
var<workgroup> weightTile: array<${d}, ${u*ce*4}>;
var<workgroup> resultTile: array<${f}, ${64*l}>;

@compute @workgroup_size(${b})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * 32u;
  let tileY = workgroupId.y * 8u;
  let blockBase = workgroupId.z * ${v/4}u;
  let phase = subgroup;
  let phaseY = subgroup >> 1u;
  let phaseX = subgroup & 1u;
  let resultBase = subgroup * ${16*l}u;
  ${re.join(`
  `)}

  ${At(g,[ue(6,18,de),le(16,m,0)],me.join(`
    `),b,x,d,c)}

  ${At(_,[ue(10,34,pe),le(9,h,16*m*r*4)],he,b,x,d,c)}

  ${ge.join(`
  `)}
}
`}function Rt(e){return e.op===`concat`?e.inputs:e.op===`fusedUpsampleConcatConv2d`?e.inputs.map(e=>e.value):[e.input]}function zt(e,t=`auto`){let n=e.features.has(`shader-f16`);if(t===`fp16`&&!n)throw Error(`OIDN FP16 was requested but the OIDNGPUDevice does not have shader-f16 enabled`);return t===`auto`?n?`fp16`:`fp32`:t}var Bt=class{_device;usedKernels=/* @__PURE__ */ new Set;get weightBuffers(){return[...this._packedConvs.values()].flatMap(e=>[e.weights,e.bias])}precision;kernelSetting;gemm;maxSpatialInputBlocks;subgroupsAvailable;subgroupMatrix;subgroupMatrixOutputFragments;subgroupMatrixSubPixel;subgroupMatrixDoubleBuffer;_subgroupMatrixFixedFragments;_quadConvEnabled;_quadConvLayers=/* @__PURE__ */ new Set;_model;_gemmByOutputBlocks=/* @__PURE__ */ new Map;_packedConvs=/* @__PURE__ */ new Map;_pipelineCache;_executionCache=/* @__PURE__ */ new Map;_retiredExecutions=/* @__PURE__ */ new Set;_clock=0;_shapeCacheSize;_profileNextExecution=!1;_profileOperations=0;_resources=new Ve;_disposed=!1;constructor(e,t,n={},r=!1){this._device=e,this._pipelineCache=Ue(e),this.precision=zt(e,n.precision??`auto`),this.kernelSetting=n.kernel??`auto`;let i=n.gemm?.workgroupSize??[8,8];if(this.gemm=Object.freeze({tilePolicy:n.gemm?.tilePolicy??(n.gemm?.workgroupSize?`fixed`:`output-aligned`),decoderLoad:n.gemm?.decoderLoad??`per-load`,decoderSubPixel:n.gemm?.decoderSubPixel??this.precision===`fp16`,unrollRows:n.gemm?.unrollRows??!1,poolLayout:n.gemm?.poolLayout??`channels`,sharedLayout:n.gemm?.sharedLayout??(this.precision===`fp16`?`padded-input`:`padded`),accumulationOrder:n.gemm?.accumulationOrder??`k-major`,finalLayer:n.gemm?.finalLayer??`shared-auto`,loadMode:n.gemm?.loadMode??`native`,addressMode:n.gemm?.addressMode??`incremental`,weightLayout:n.gemm?.weightLayout??`k-major`,rowsPerThread:n.gemm?.rowsPerThread??8,workgroupSize:Object.freeze([i[0],i[1]])}),![`fixed`,`output-aligned`].includes(this.gemm.tilePolicy))throw Error(`Unsupported GEMM tile policy: ${this.gemm.tilePolicy}`);if(![`per-load`,`source-first`].includes(this.gemm.decoderLoad))throw Error(`Unsupported GEMM decoder load: ${this.gemm.decoderLoad}`);if(![`spatial`,`channels`].includes(this.gemm.poolLayout))throw Error(`Unsupported GEMM pool layout: ${this.gemm.poolLayout}`);if(![`linear`,`padded`,`padded-input`,`padded-weights`].includes(this.gemm.sharedLayout))throw Error(`Unsupported GEMM shared layout: ${this.gemm.sharedLayout}`);if(![`k-major`,`row-major`].includes(this.gemm.accumulationOrder))throw Error(`Unsupported GEMM accumulation order: ${this.gemm.accumulationOrder}`);if(![`direct`,`shared-input`,`shared-input-weights`,`shared-auto`].includes(this.gemm.finalLayer))throw Error(`Unsupported GEMM final layer: ${this.gemm.finalLayer}`);if(![`native`,`packed-weights`,`packed-all`].includes(this.gemm.loadMode))throw Error(`Unsupported GEMM load mode: ${this.gemm.loadMode}`);if(![`analytic`,`incremental`,`base-offset`].includes(this.gemm.addressMode))throw Error(`Unsupported GEMM address mode: ${this.gemm.addressMode}`);if(![`output-major`,`k-major`].includes(this.gemm.weightLayout))throw Error(`Unsupported GEMM weight layout: ${this.gemm.weightLayout}`);let a=A(this.gemm),o=(j(this.gemm).input+j(this.gemm).weights)*4*(this.precision===`fp16`?2:4);if(![2,4,8].includes(a.rowsPerThread)||![4,8,16].includes(a.workgroupX)||![4,8].includes(a.workgroupY)||i.length!==2||a.workgroupX>e.limits.maxComputeWorkgroupSizeX||a.workgroupY>e.limits.maxComputeWorkgroupSizeY||a.workgroupX*a.workgroupY>e.limits.maxComputeInvocationsPerWorkgroup||o>e.limits.maxComputeWorkgroupStorageSize)throw Error(`Unsupported GEMM tile configuration for this OIDNGPUDevice`);this.subgroupsAvailable=e.features.has(`subgroups`);let s=e.limits;this._quadConvEnabled=r&&this.kernelSetting===`auto`&&!n.gemm&&this.precision===`fp16`&&this.subgroupsAvailable&&t.spec.family===`oidn-unet-small`&&s.maxComputeWorkgroupSizeX>=8&&s.maxComputeWorkgroupSizeY>=4&&s.maxComputeInvocationsPerWorkgroup>=128&&s.maxComputeWorkgroupStorageSize>=We(8,8);let c=n.subgroupMatrix??{},l=this.kernelSetting===`subgroup-matrix`?Et(e,c.accumulation):void 0;this.subgroupMatrixOutputFragments=l?Dt(l,c):0,this.subgroupMatrixSubPixel=c.subPixel??!0,this._subgroupMatrixFixedFragments=c.outputFragments!==void 0;let u=t=>l!==void 0&&Ot(l,this.subgroupMatrixOutputFragments,this.subgroupMatrixSubPixel,t)<=e.limits.maxComputeWorkgroupStorageSize;if(l&&c.outputFragments===void 0&&!u(!1)&&(this.subgroupMatrixOutputFragments=1),this.subgroupMatrixDoubleBuffer=(c.doubleBuffer??!1)&&u(!0),l&&4*l.subgroupSize<=e.limits.maxComputeInvocationsPerWorkgroup&&4*l.subgroupSize<=e.limits.maxComputeWorkgroupSizeX&&u(this.subgroupMatrixDoubleBuffer)&&(this.subgroupMatrix=l),this.maxSpatialInputBlocks=this.precision===`fp16`&&e.limits.maxComputeInvocationsPerWorkgroup>=64&&e.limits.maxComputeWorkgroupSizeX>=8&&e.limits.maxComputeWorkgroupSizeY>=8?Math.floor(e.limits.maxComputeWorkgroupStorageSize/800):0,this._shapeCacheSize=Math.max(1,n.shapeCacheSize??2),t.inputChannels%3!=0||t.inputChannels<3||t.inputChannels>9)throw Error(`Native OIDN expects 3, 6, or 9 input channels, got ${t.inputChannels}`);this._model={spec:t.spec,inputChannels:t.inputChannels,outputChannels:t.outputChannels,channelsByValue:new Map(t.channelsByValue),convChannels:new Map(t.convChannels)};let d=je(this._model,{fuseConvPool:!1});if(this._quadConvEnabled)for(let e of d.nodes){if(e.op!==`conv2d`||e.activation!==`relu`||e.id===this._model.spec.output)continue;let{inputChannels:t,outputChannels:n}=this._model.convChannels.get(e.id);n!==32||s.maxComputeWorkgroupStorageSize<We(M(t),4)||((e.id===`enc_conv1`||e.id===`enc_conv2`||e.id===`enc_conv3`||e.id===`enc_conv4`)&&t===32||e.id===`dec_conv1b`&&(t===32||t===64)||e.id===`dec_conv2b`&&t===64)&&this._quadConvLayers.add(e.id)}let f=/* @__PURE__ */ new Map;for(let e of d.nodes){if(e.op===`fusedUpsampleConcatConv2d`){let t=this._subPixelDecoder(e);t&&f.set(e.conv.id,t)}if(e.op!==`conv2d`&&e.op!==`maxPool2d`&&e.op!==`fusedUpsampleConcatConv2d`)throw Error(`Native OIDN descriptor ${t.spec.id} leaves unsupported ${e.op} node ${e.id} after graph optimization`)}try{for(let[n,r]of t.convTensors){let i=this._selectConvKernel(M(r.inputChannels),n===t.spec.output,n),a=i===`implicit-gemm`?this.gemm.weightLayout:i===`subgroup-matrix`?`k-major`:`output-major`,o=f.get(n),s=o?It(e,n,r,this.precision,o.sourceBlocks,o.upsampledSource):rt(e,n,r,this.precision,a);this._resources.track(`gpu-buffer`,s.weights),this._resources.track(`gpu-buffer`,s.bias),this._packedConvs.set(n,s)}}catch(e){for(let e of this._packedConvs.values())this._releaseBuffer(e.weights),this._releaseBuffer(e.bias);throw this._packedConvs.clear(),e}}_pipeline(e,t){let n=this._pipelineCache.get(e);return n||(n=this._device.createComputePipeline({label:`oidn/${e}`,layout:`auto`,compute:{module:this._device.createShaderModule({label:`oidn/${e}`,code:t}),entryPoint:`main`}}),this._pipelineCache.set(e,n)),n}_nodePipelineSpec(e,t,n=this.subgroupMatrixOutputFragments){if(e.op===`conv2d`){let r=t?`fp32`:this.precision,i=M(this._model.convChannels.get(e.id).inputChannels),a=M(this._model.convChannels.get(e.id).outputChannels),o=this._gemmForOutput(a),s=this._selectConvKernel(i,t,e.id),c=o.finalLayer===`shared-input-weights`||o.finalLayer===`shared-auto`&&Ie(this.precision,i,!0)<=this._device.limits.maxComputeWorkgroupStorageSize;return s!==`subgroup-matrix`&&t&&this._model.convChannels.get(e.id).outputChannels===3&&(this.kernelSetting===`auto`||this.kernelSetting===`implicit-gemm`||this.kernelSetting===`subgroup-matrix`)&&o.finalLayer!==`direct`&&this._device.limits.maxComputeWorkgroupSizeX>=8&&this._device.limits.maxComputeWorkgroupSizeY>=8&&this._device.limits.maxComputeInvocationsPerWorkgroup>=64&&Ie(this.precision,i,c)<=this._device.limits.maxComputeWorkgroupStorageSize?{key:`conv-final-rgb/${this.precision}/${e.activation}/in${i}/weights-${c?`shared`:`storage`}`,kernel:`direct`,code:Be(this.precision,e.activation,i,c)}:this._quadConvLayers.has(e.id)?this._quadPipelineSpec(i,!1):s===`subgroup-matrix`?this._subgroupMatrixSpec(`conv/${e.activation}/in${i}/out${a}`,r,e.activation,i,a,n):{key:`conv-${s}/${this.precision}/${r}/${e.activation}/in${i}/out${a}`+(s===`implicit-gemm`?`/address-${o.addressMode}/weights-${o.weightLayout}-v1/tile-${o.workgroupSize.join(`x`)}-r${o.rowsPerThread}/loads-${o.loadMode}/shared-${o.sharedLayout}/acc-${o.accumulationOrder}/unroll-${Number(o.unrollRows)}`:``),kernel:s,code:s===`implicit-gemm`?vt(this.precision,r,e.activation,i,a,o):s===`spatial`?ft(this.precision,r,e.activation,i,a):s===`subgroup`?dt(this.precision,r,e.activation,i,a):ut(this.precision,r,e.activation,i,a)}}if(e.op===`maxPool2d`){let t=M(this._model.channelsByValue.get(e.id)),n=this._coalescedPool();return{key:`max-pool/${this.precision}/out${t}/${n?`channels`:`spatial`}`,kernel:`direct`,code:bt(this.precision,t,n)}}if(e.op===`fusedConvReluMaxPool2d`){let t=M(this._model.convChannels.get(e.conv.id).inputChannels),r=M(this._model.convChannels.get(e.conv.id).outputChannels);return this._quadConvLayers.has(e.conv.id)?this._quadPipelineSpec(t,!0):this._matrixPool()?this._subgroupMatrixSpec(`conv-pool/${e.conv.activation}/in${t}/out${r}`,this.precision,e.conv.activation,t,r,n,void 0,!0):{key:`conv-pool/${this.precision}/${e.conv.activation}/in${t}/out${r}`,kernel:`direct`,code:yt(this.precision,e.conv.activation,t,r)}}if(e.op===`fusedUpsampleConcatConv2d`){if(e.inputs.length!==2)throw Error(`Native fused decoder ${e.id} requires two inputs`);let r=e.inputs.map(e=>M(this._model.channelsByValue.get(e.value))),i=e.inputs.findIndex(e=>e.upsample);if(i!==0&&i!==1)throw Error(`Native fused decoder ${e.id} has no upsample input`);let a=r[0]+r[1],o=t?`fp32`:this.precision,s=this._selectConvKernel(a,t),c=s===`subgroup`?`direct`:s,l=M(this._model.convChannels.get(e.conv.id).outputChannels);if(this._quadConvEnabled&&e.id===`dec_conv1a`&&e.conv.activation===`relu`&&i===0&&r[0]===8&&r[1]<=3&&l===8&&this._subPixelDecoder(e))return{key:`decoder-spatial-quad/in${r.join(`+`)}`,kernel:`spatial`,quad:!0,code:mt(r[1],r[0])};if(c===`subgroup-matrix`&&this._subPixelDecoder(e)){let t=this.subgroupMatrix;return{key:`subgroup-matrix-subpixel/${this.precision}/${o}/${t.dialect}/${t.componentType}-${t.resultType}-${t.size}-sg${t.subgroupSize}/n${n}${this.subgroupMatrixDoubleBuffer?`-db`:``}/${e.conv.activation}/${r.join(`+`)}/out${l}/up${i}`,kernel:`subgroup-matrix`,code:Lt(this.precision,o,e.conv.activation,l,t,n,r,i,this.subgroupMatrixDoubleBuffer)}}if(c===`subgroup-matrix`)return this._subgroupMatrixSpec(`decoder/${e.conv.activation}/${r.join(`+`)}/out${l}/up${i}`,o,e.conv.activation,a,l,n,{sourceBlocks:r,upsampledSource:i});let u=this._gemmForOutput(l);return{key:`decoder-${c}${c===`implicit-gemm`&&this._subPixelDecoder(e)?`-subpixel`:``}/${this.precision}/${o}/${e.conv.activation}/${r.join(`+`)}/out${l}/up${i}`+(c===`implicit-gemm`?`/address-${u.addressMode}/weights-${u.weightLayout}-v1/tile-${u.workgroupSize.join(`x`)}-r${u.rowsPerThread}/loads-${u.loadMode}/shared-${u.sharedLayout}/acc-${u.accumulationOrder}/unroll-${Number(u.unrollRows)}/decoder-${u.decoderLoad}`:``),kernel:c,code:c===`implicit-gemm`?(this._subPixelDecoder(e)?St:xt)(this.precision,o,e.conv.activation,r,i,l,u):c===`spatial`?wt(this.precision,o,e.conv.activation,r,i,l):Ct(this.precision,o,e.conv.activation,r,i,l)}}throw Error(`Native OIDN does not implement unfused ${e.op} node ${e.id}`)}_subPixelDecoder(e){if(e.id===this._model.spec.output||e.inputs.length!==2)return;let t=this._selectConvKernel(M(this._model.convChannels.get(e.conv.id).inputChannels),!1);if(!(t===`subgroup-matrix`&&this.subgroupMatrixSubPixel)&&!(t===`implicit-gemm`&&this.gemm.decoderSubPixel&&this.gemm.weightLayout===`k-major`))return;let n=e.inputs[0].upsample?0:e.inputs[1].upsample?1:-1;if(n!==-1)return{sourceBlocks:e.inputs.map(e=>M(this._model.channelsByValue.get(e.value))),upsampledSource:n}}_subgroupMatrixSpec(e,t,n,r,i,a,o,s=!1){let c=this.subgroupMatrix;return{key:`subgroup-matrix/${this.precision}/${t}/${c.dialect}/${c.componentType}-${c.resultType}-${c.size}-sg${c.subgroupSize}/n${a}${this.subgroupMatrixDoubleBuffer?`-db`:``}/${e}`,kernel:`subgroup-matrix`,code:Mt(this.precision,t,n,r,i,c,a,this.subgroupMatrixDoubleBuffer,o,s)}}_subgroupMatrixFragmentsFor(e){let t=Math.min(this.subgroupMatrixOutputFragments,Math.ceil(M(e.channels)*4/this.subgroupMatrix.size));return this._subgroupMatrixFixedFragments||t===1?t:Math.ceil(e.width/32)*Math.ceil(e.height/8)*Math.ceil(M(e.channels)*4/(t*this.subgroupMatrix.size))<1024?1:t}_gemmForOutput(e){if(this.gemm.tilePolicy!==`output-aligned`||this.gemm.workgroupSize[0]!==8||e<=0||e%16!=0)return this.gemm;let t=this._gemmByOutputBlocks.get(e);if(t)return t;let n=Object.freeze({...this.gemm,workgroupSize:Object.freeze([16,this.gemm.workgroupSize[1]])}),r=A(n),i=j(n),a=this._device.limits,o=r.workgroupX<=a.maxComputeWorkgroupSizeX&&r.workgroupY<=a.maxComputeWorkgroupSizeY&&r.workgroupX*r.workgroupY<=a.maxComputeInvocationsPerWorkgroup&&(i.input+i.weights)*4*(this.precision===`fp16`?2:4)<=a.maxComputeWorkgroupStorageSize?n:this.gemm;return this._gemmByOutputBlocks.set(e,o),o}_matrixPool(){let e=this.subgroupMatrix;return this._model.spec.family===`oidn-unet-large`&&this.precision===`fp16`&&e?.dialect===`naga`&&e.size===8&&e.subgroupSize===32&&e.componentType===`f16`&&e.resultType===`f32`}_convPoolOptions(){return this._matrixPool()?{fuseConvPool:!0}:{fuseConvPool:this._quadConvLayers.size>0,fuseConvPoolLayers:this._quadConvLayers}}_quadTileHeight(e){return this._device.limits.maxComputeWorkgroupStorageSize>=We(e,8)?8:4}_quadPipelineSpec(e,t){let n=this._quadTileHeight(e);return{key:`conv-spatial-quad/in${e}/${t?`pool`:`relu`}/h${n}`,kernel:`spatial`,quad:!0,code:pt(e,t,n)}}_coalescedPool(){return this.gemm.poolLayout===`channels`&&(this.kernelSetting===`auto`||this.kernelSetting===`implicit-gemm`||this.kernelSetting===`subgroup-matrix`)}_selectConvKernel(e,t,n){let r=this.precision===`fp16`&&e<=this.maxSpatialInputBlocks;return this.kernelSetting===`direct`?`direct`:this.kernelSetting===`spatial`?r?`spatial`:`direct`:this.kernelSetting===`implicit-gemm`?t?`direct`:`implicit-gemm`:this.kernelSetting===`subgroup`?this.subgroupsAvailable?`subgroup`:`direct`:this.kernelSetting===`subgroup-matrix`?t?this.subgroupMatrix?.dialect===`naga`?`subgroup-matrix`:`direct`:this.subgroupMatrix?`subgroup-matrix`:`implicit-gemm`:t?`direct`:n&&this._quadConvLayers.has(n)?`spatial`:`implicit-gemm`}_nodePipeline(e,t){let{key:n,code:r}=this._nodePipelineSpec(e,t);return this._pipeline(n,r)}_createExecution(e,t){let n=Pe(this._model,e,t,this._convPoolOptions()),r=n.nodes.some(e=>e.op===`fusedConvReluMaxPool2d`),i=/* @__PURE__ */ new Map,a=[],o=[],s=/* @__PURE__ */ new Map;n.nodes.forEach((e,t)=>{for(let n of Rt(e))s.set(n,t)}),s.set(n.spec.output,n.nodes.length);let c=[],l=e=>(c.push(e),this._resources.track(`gpu-buffer`,e));try{let c=(e,t,n,i)=>{let a=Je(t,n),c=o.filter(e=>e.lastUse<i),l=c.filter(e=>e.capacity>=a).sort((e,t)=>e.capacity-t.capacity)[0];!l&&r&&(l=c.sort((e,t)=>t.capacity-e.capacity)[0]),l||(l={capacity:0,lastUse:-2,values:[]},o.push(l)),l.capacity=Math.max(l.capacity,a),l.lastUse=s.get(e)??-1,l.values.push(e)};c(n.spec.input,n.inputShape,this.precision===`fp16`?2:4,-1),n.plannedNodes.forEach(({node:e,outputShape:t},r)=>{let i=e.id===n.spec.output;c(e.id,t,i||this.precision===`fp32`?4:2,r)}),o.forEach((n,r)=>{let o=l(this._device.createBuffer({label:`oidn/activation/${e}x${t}/${r}`,size:qe(n.capacity,4),usage:k.STORAGE|k.COPY_SRC|k.COPY_DST}));a.push({buffer:o,capacity:n.capacity});for(let e of n.values)i.set(e,o)});let u=this._model.inputChannels/3,d=`pack/${this.precision}/${u}`,f=this._pipeline(d,Tt(this.precision,u)),p=[],m=[],h=[],g=[],_=[],v=[];n.plannedNodes.forEach(({node:r,outputShape:a},o)=>{let s=r.id===n.spec.output,c=this.subgroupMatrix?this._subgroupMatrixFragmentsFor(a):0,u=this._nodePipelineSpec(r,s,c);u.kernel&&this.usedKernels.add(u.kernel);let d=this._pipeline(u.key,u.code);p.push(d),m.push(u.kernel??`direct`),h.push(u.quad??!1),g.push(u.kernel===`subgroup-matrix`?c:0);let f=i.get(r.id),y,b,x;if(r.op===`conv2d`){let e=n.valueShapes.get(r.input);x=r.id,b=[e.width,e.height,a.width,a.height,M(e.channels),M(a.channels)];let t=this._packedConvs.get(x);y=[{binding:0,resource:{buffer:i.get(r.input)}},{binding:1,resource:{buffer:t.weights}},{binding:2,resource:{buffer:t.bias}},{binding:3,resource:{buffer:f}}]}else if(r.op===`maxPool2d`){let e=n.valueShapes.get(r.input);b=[e.width,e.height,a.width,a.height,M(a.channels)],y=[{binding:0,resource:{buffer:i.get(r.input)}},{binding:1,resource:{buffer:f}}]}else if(r.op===`fusedConvReluMaxPool2d`){let e=n.valueShapes.get(r.input);x=r.conv.id,b=[e.width,e.height,a.width,a.height,M(e.channels),M(a.channels)];let t=this._packedConvs.get(x);y=[{binding:0,resource:{buffer:i.get(r.input)}},{binding:1,resource:{buffer:t.weights}},{binding:2,resource:{buffer:t.bias}},{binding:3,resource:{buffer:f}}]}else if(r.op===`fusedUpsampleConcatConv2d`){x=r.conv.id;let e=n.valueShapes.get(r.inputs[0].value),t=n.valueShapes.get(r.inputs[1].value);b=[a.width,a.height,M(a.channels),M(this._model.convChannels.get(x).inputChannels),e.width,e.height,t.width,t.height];let o=this._packedConvs.get(x);y=[{binding:0,resource:{buffer:i.get(r.inputs[0].value)}},{binding:1,resource:{buffer:i.get(r.inputs[1].value)}},{binding:2,resource:{buffer:o.weights}},{binding:3,resource:{buffer:o.bias}},{binding:4,resource:{buffer:f}}]}else throw Error(`Unexpected native node ${r.op}`);let S=l(nt(this._device,`oidn/${r.id}/params/${e}x${t}`,b));v.push(S),y.push({binding:y.length,resource:{buffer:S}}),_.push(this._device.createBindGroup({label:`oidn/${r.id}/bindings`,layout:d.getBindGroupLayout(0),entries:y}))});let y=l(nt(this._device,`oidn/input/params/${e}x${t}`,[e,t,M(this._model.inputChannels),this._model.inputChannels]));return v.push(y),{plan:n,valueBuffers:i,slots:a,nodeBindings:_,nodePipelines:p,nodeKernels:m,nodeQuads:h,nodeFragments:g,inputPipeline:f,inputUniform:y,ownedBuffers:v,lastUsed:++this._clock}}catch(e){for(let e of c)this._releaseBuffer(e);throw e}}_execution(e,t){if(this._disposed)throw Error(`Native OIDN executor is disposed`);let n=`${e}x${t}`,r=this._executionCache.get(n);if(!r&&(r=this._createExecution(e,t),this._executionCache.set(n,r),this._executionCache.size>this._shapeCacheSize)){let e=[...this._executionCache.entries()].filter(([e])=>e!==n).sort((e,t)=>e[1].lastUsed-t[1].lastUsed)[0];e&&(this._executionCache.delete(e[0]),this._retireExecution(e[1]))}return r.lastUsed=++this._clock,r}_retireExecution(e){this._destroyExecution(e)}prewarm(e){for(let t of e)this._execution(t.width,t.height)}profileNextExecution(){return this._device.features.has(`timestamp-query`)?(this._profileNextExecution=!0,!0):!1}packedInputBuffer(e,t){let n=this._execution(e,t);return n.valueBuffers.get(n.plan.spec.input)}executePacked(e,t){return this._execute([],e,t,!0)}execute(e,t,n){return this._execute(e,t,n,!1)}_execute(e,t,n,r,i,a){let o=this._model.inputChannels/3;if(!r&&e.length!==o)throw Error(`Native OIDN expected ${o} input buffers, got ${e.length}`);let s=this._execution(t,n),c=s.valueBuffers.get(s.plan.spec.output),l=[...r?[]:[`input-pack`],...s.plan.nodes.map(e=>e.op===`fusedConvReluMaxPool2d`&&this._quadConvLayers.has(e.conv.id)?`${e.conv.id}+${e.id}`:e.id)],u=this._profileNextExecution&&this._device.features.has(`timestamp-query`);this._profileNextExecution=!1;let d=l.length*2,f=u?this._resources.track(`gpu-query-set`,this._device.createQuerySet({type:`timestamp`,count:d})):void 0,p=d*8,m,h;try{m=u?this._resources.track(`gpu-buffer`,this._device.createBuffer({label:`oidn/profile/resolve/${t}x${n}`,size:p,usage:k.QUERY_RESOLVE|k.COPY_SRC})):void 0,h=u?this._resources.track(`gpu-buffer`,this._device.createBuffer({label:`oidn/profile/readback/${t}x${n}`,size:p,usage:k.COPY_DST|k.MAP_READ})):void 0}catch(e){throw this._releaseBuffer(h),this._releaseBuffer(m),this._releaseQuerySet(f),e}let g=(e,t)=>({label:e,...f?{timestampWrites:{querySet:f,beginningOfPassWriteIndex:t*2,endOfPassWriteIndex:t*2+1}}:{}}),_=c;try{let l=i??this._device.createCommandEncoder({label:`oidn/native/${t}x${n}`});if(!r){let r=e.map((e,t)=>({binding:t,resource:{buffer:e}}));r.push({binding:o,resource:{buffer:s.valueBuffers.get(s.plan.spec.input)}}),r.push({binding:o+1,resource:{buffer:s.inputUniform}});let i=this._device.createBindGroup({label:`oidn/input/bindings`,layout:s.inputPipeline.getBindGroupLayout(0),entries:r}),a=l.beginComputePass(g(`oidn/input-pack`,0));a.setPipeline(s.inputPipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(Math.ceil(t/8),Math.ceil(n/8),M(this._model.inputChannels)),a.end()}s.plan.plannedNodes.forEach(({node:e,outputShape:t},n)=>{let i=l.beginComputePass(g(`oidn/${s.plan.nodes[n].id}`,n+ +!r));if(i.setPipeline(s.nodePipelines[n]),i.setBindGroup(0,s.nodeBindings[n]),e.op===`maxPool2d`&&this._coalescedPool()){let e=Math.ceil(t.width*M(t.channels)/8),n=this._device.limits.maxComputeWorkgroupsPerDimension;i.dispatchWorkgroups(Math.min(e,n),Math.ceil(t.height/8),Math.ceil(e/n))}else if(s.nodeKernels[n]===`subgroup-matrix`)i.dispatchWorkgroups(Math.ceil(t.width*(e.op===`fusedConvReluMaxPool2d`?2:1)/32),Math.ceil(t.height*(e.op===`fusedConvReluMaxPool2d`?2:1)/8),Math.ceil(M(t.channels)/(s.nodeFragments[n]*this.subgroupMatrix.size/4)));else if(s.nodeQuads?.[n]){let n=e.op===`fusedConvReluMaxPool2d`,r=n?e.conv.id:e.id,a=M(this._model.convChannels.get(r).inputChannels),o=n?2:1,s=e.op===`fusedUpsampleConcatConv2d`?8:this._quadTileHeight(a);i.dispatchWorkgroups(Math.ceil(t.width*o/16),Math.ceil(t.height*o/s))}else if(s.nodeKernels[n]===`implicit-gemm`){let n=A(this._gemmForOutput(M(t.channels))),r=e.op===`fusedUpsampleConcatConv2d`&&this._subPixelDecoder(e)!==void 0;i.dispatchWorkgroups(Math.ceil((r?Math.ceil(t.width/2)*Math.ceil(t.height/2):t.width*t.height)/n.tileM),Math.ceil(M(t.channels)/n.tileNBlocks),r?4:1)}else i.dispatchWorkgroups(Math.ceil(t.width/8),Math.ceil(t.height/8),M(t.channels));i.end()}),f&&(l.resolveQuerySet(f,0,d,m,0),l.copyBufferToBuffer(m,0,h,0,p)),a&&(_=a(c)),this._device.queue.submit([l.finish()])}catch(e){throw this._releaseBuffer(h),this._releaseBuffer(m),this._releaseQuerySet(f),e}return f&&(this._profileOperations++,this._readProfile(f,m,h,l)),_}_readProfile(e,t,n,r){this._releaseQuerySet(e),this._releaseBuffer(t),this._releaseBuffer(n),this._profileOperations--}_releaseBuffer(e){this._resources.release(`gpu-buffer`,e,()=>e.destroy())}_releaseQuerySet(e){this._resources.release(`gpu-query-set`,e,()=>e.destroy())}_destroyExecution(e){e.slots.forEach(e=>this._releaseBuffer(e.buffer)),e.ownedBuffers.forEach(e=>this._releaseBuffer(e))}getResourceInfo(){return this._resources.snapshot(this._retiredExecutions.size+this._profileOperations)}dispose(){if(!this._disposed){this._disposed=!0;for(let e of this._packedConvs.values())this._releaseBuffer(e.weights),this._releaseBuffer(e.bias);this._packedConvs.clear();for(let e of this._executionCache.values())this._destroyExecution(e);this._executionCache.clear();for(let e of this._retiredExecutions)this._destroyExecution(e);this._retiredExecutions.clear()}}};function Vt(e){return e}const Ht=/* @__PURE__ */ new WeakMap;var Ut=class extends Bt{_lastExecutionProfile;constructor(e,t,n){super(Vt(e),t,n,!0)}execute(e,t,n){return super.execute(e,t,n)}executeTile(e,t,n,r,i){return this._execute(t??[],n,r,t===void 0,e,e=>i(e))}get _asyncDevice(){return this._device}get _pipelinePromises(){let e=Ht.get(this._device);return e||(e=/* @__PURE__ */ new Map,Ht.set(this._device,e)),e}getLastExecutionProfile(){return this._lastExecutionProfile}_pipelineAsync(e,t){let n=this._pipelineCache.get(e);if(n)return Promise.resolve(n);let r=this._pipelinePromises.get(e);if(r)return r;let i=this._asyncDevice.createComputePipelineAsync({label:`oidn/${e}`,layout:`auto`,compute:{module:this._device.createShaderModule({label:`oidn/${e}`,code:t}),entryPoint:`main`}}).then(t=>(this._pipelineCache.set(e,t),this._pipelinePromises.delete(e),t),t=>{throw this._pipelinePromises.delete(e),t});return this._pipelinePromises.set(e,i),i}_retireExecution(e){this._retiredExecutions.add(e),this._asyncDevice.queue.onSubmittedWorkDone().catch(()=>void 0).then(()=>{this._retiredExecutions.delete(e),this._destroyExecution(e)})}async prepare(){if(this._disposed)throw Error(`Native OIDN executor is disposed`);let e=je(this._model,this.subgroupMatrix?{fuseConvPool:!1}:this._convPoolOptions()),t=this._model.inputChannels/3,n=[{key:`pack/${this.precision}/${t}`,code:Tt(this.precision,t)},...e.nodes.map(t=>this._nodePipelineSpec(t,t.id===e.spec.output))];await Promise.all(n.map(({key:e,code:t})=>this._pipelineAsync(e,t)))}_readProfile(e,t,n,r){this._lastExecutionProfile=(async()=>{try{await n.mapAsync(Fe.READ);let e=new Uint32Array(n.getMappedRange()),t=t=>e[t*2+1]*4294967296+e[t*2],i=r.map((e,n)=>({id:e,durationMs:(t(n*2+1)-t(n*2))/1e6}));return{totalMs:i.reduce((e,t)=>e+t.durationMs,0),layers:i}}finally{n.mapState===`mapped`&&n.unmap(),this._releaseQuerySet(e),this._releaseBuffer(t),this._releaseBuffer(n),this._profileOperations--}})()}async executeCPU(e,t,n){let r=t*n*this._model.inputChannels;if(e.length!==r)throw Error(`Native OIDN CPU input has ${e.length} values, expected ${r}`);let i=this._execution(t,n),a=this._model.inputChannels/3,o=t*n;i.cpuInputBuffers||(i.cpuInputBuffers=Array.from({length:a},(e,r)=>{let a=this._device.createBuffer({label:`oidn/cpu-input/${t}x${n}/${r}`,size:o*16,usage:k.STORAGE|k.COPY_DST});return this._resources.track(`gpu-buffer`,a),i.ownedBuffers.push(a),a}),i.cpuReadbackBuffer=this._device.createBuffer({label:`oidn/cpu-readback/${t}x${n}`,size:o*16,usage:k.COPY_DST|k.MAP_READ}),this._resources.track(`gpu-buffer`,i.cpuReadbackBuffer),i.ownedBuffers.push(i.cpuReadbackBuffer));for(let t=0;t<a;t++){let n=new Float32Array(o*4);for(let r=0;r<o;r++){let i=r*this._model.inputChannels+t*3,a=r*4;n[a]=e[i],n[a+1]=e[i+1],n[a+2]=e[i+2]}this._device.queue.writeBuffer(i.cpuInputBuffers[t],0,new Uint8Array(n.buffer,n.byteOffset,n.byteLength))}let s=super.execute(i.cpuInputBuffers,t,n),c=this._device.createCommandEncoder({label:`oidn/cpu-readback/${t}x${n}`});c.copyBufferToBuffer(s,0,i.cpuReadbackBuffer,0,o*16),this._device.queue.submit([c.finish()]),await i.cpuReadbackBuffer.mapAsync(Fe.READ);let l=new Float32Array(i.cpuReadbackBuffer.getMappedRange()),u=new Float32Array(o*3);for(let e=0;e<o;e++)u[e*3]=l[e*4],u[e*3+1]=l[e*4+1],u[e*3+2]=l[e*4+2];return i.cpuReadbackBuffer.unmap(),u}};const Wt=`This constructor is not a subclass of Float16Array`,Gt=`The constructor property value is not an object`,Kt=`Attempting to access detached ArrayBuffer`,qt=`Cannot convert undefined or null to object`,Jt=`Cannot mix BigInt and other types, use explicit conversions`,Yt=`@@iterator property is not callable`,Xt=`Reduce of empty array with no initial value`,Zt=`Offset is out of bounds`;function L(e){return(t,...n)=>R(e,t,n)}function Qt(e,t){return L(nn(e,t).get)}const{apply:R,construct:$t,defineProperty:en,get:tn,getOwnPropertyDescriptor:nn,getPrototypeOf:rn,has:an,ownKeys:on,set:sn,setPrototypeOf:cn}=Reflect,ln=Proxy,{EPSILON:un,MAX_SAFE_INTEGER:dn,isFinite:fn,isNaN:pn}=Number,{iterator:z,species:mn,toStringTag:hn,for:gn}=Symbol,_n=Object,{create:vn,defineProperty:yn,freeze:bn,is:xn}=_n,Sn=_n.prototype,Cn=Sn.__lookupGetter__?L(Sn.__lookupGetter__):(e,t)=>{if(e==null)throw G(qt);let n=_n(e);do{let e=nn(n,t);if(e!==void 0)return B(e,`get`)?e.get:void 0}while((n=rn(n))!==null)},B=_n.hasOwn||L(Sn.hasOwnProperty),wn=Array,Tn=wn.isArray,En=wn.prototype,Dn=L(En.join),On=L(En.push),kn=L(En.toLocaleString),An=En[z],jn=L(An),{abs:Mn,trunc:Nn}=Math,Pn=ArrayBuffer,Fn=Pn.isView,In=Pn.prototype,Ln=L(In.slice),Rn=Qt(In,`byteLength`),zn=typeof SharedArrayBuffer<`u`?SharedArrayBuffer:null,Bn=zn&&Qt(zn.prototype,`byteLength`),Vn=rn(Uint8Array),Hn=Vn.from,V=Vn.prototype,Un=V[z],Wn=L(V.keys),Gn=L(V.values),Kn=L(V.entries),qn=L(V.set),Jn=L(V.reverse),Yn=L(V.fill),Xn=L(V.copyWithin),Zn=L(V.sort),Qn=L(V.slice),$n=L(V.subarray),H=Qt(V,`buffer`),er=Qt(V,`byteOffset`),U=Qt(V,`length`),tr=Qt(V,hn),nr=Uint8Array,W=Uint16Array,rr=(...e)=>R(Hn,W,e),ir=Uint32Array,ar=Float32Array,or=rn([][z]()),sr=L(or.next),cr=L((function*(){})().next),lr=rn(or),ur=DataView.prototype;ur.getUint16,ur.setUint16;const G=TypeError,dr=RangeError,fr=WeakSet,pr=fr.prototype,mr=L(pr.add),hr=L(pr.has),gr=WeakMap,_r=gr.prototype,vr=L(_r.get),yr=L(_r.has),br=L(_r.set),xr=new gr,Sr=vn(null,{next:{value:function(){let e=vr(xr,this);return sr(e)}},[z]:{value:function(){return this}}});function Cr(e){if(e[z]===An&&or.next===sr)return e;let t=vn(Sr);return br(xr,t,jn(e)),t}const wr=new gr,Tr=vn(lr,{next:{value:function(){let e=vr(wr,this);return cr(e)},writable:!0,configurable:!0}});for(let e of on(or))e!==`next`&&yn(Tr,e,nn(or,e));function Er(e){let t=vn(Tr);return br(wr,t,e),t}function Dr(e){return typeof e==`object`&&!!e||typeof e==`function`}function Or(e){return typeof e==`object`&&!!e}function kr(e){return tr(e)!==void 0}function Ar(e){let t=tr(e);return t===`BigInt64Array`||t===`BigUint64Array`}function jr(e){try{return!Tn(e)&&(Rn(e),!0)}catch{return!1}}function Mr(e){if(zn===null)return!1;try{return Bn(e),!0}catch{return!1}}function Nr(e){return jr(e)||Mr(e)}function Pr(e){return Tn(e)?e[z]===An&&or.next===sr:!1}function Fr(e){return kr(e)?e[z]===Un&&or.next===sr:!1}function Ir(e){if(typeof e!=`string`)return!1;let t=+e;return e!==t+``||!fn(t)?!1:t===Nn(t)}const Lr=gn(`__Float16Array__`);function Rr(e){if(!Or(e))return!1;let t=rn(e);if(!Or(t))return!1;let n=t.constructor;if(n===void 0)return!1;if(!Dr(n))throw G(Gt);return an(n,Lr)}const zr=1/un;function Br(e){return e+zr-zr}const Vr=6103515625e-14,Hr=.0009765625,Ur=Hr*Vr,Wr=Hr*zr;function Gr(e){let t=+e;if(!fn(t)||t===0)return t;let n=t>0?1:-1,r=Mn(t);if(r<Vr)return n*Br(r/Ur)*Ur;let i=(1+Wr)*r,a=i-(i-r);return a>65504||pn(a)?n*(1/0):n*a}const Kr=new Pn(4),qr=new ar(Kr),Jr=new ir(Kr),K=new W(512),q=new nr(512);for(let e=0;e<256;++e){let t=e-127;t<-24?(K[e]=0,K[e|256]=32768,q[e]=24,q[e|256]=24):t<-14?(K[e]=1024>>-t-14,K[e|256]=1024>>-t-14|32768,q[e]=-t-1,q[e|256]=-t-1):t<=15?(K[e]=t+15<<10,K[e|256]=t+15<<10|32768,q[e]=13,q[e|256]=13):t<128?(K[e]=31744,K[e|256]=64512,q[e]=24,q[e|256]=24):(K[e]=31744,K[e|256]=64512,q[e]=13,q[e|256]=13)}function J(e){qr[0]=Gr(e);let t=Jr[0],n=t>>23&511;return K[n]+((t&8388607)>>q[n])}const Yr=new ir(2048);for(let e=1;e<1024;++e){let t=e<<13,n=0;for(;!(t&8388608);)t<<=1,n-=8388608;t&=-8388609,n+=947912704,Yr[e]=t|n}for(let e=1024;e<2048;++e)Yr[e]=939524096+(e-1024<<13);const Xr=new ir(64);for(let e=1;e<31;++e)Xr[e]=e<<23;Xr[31]=0x47800000,Xr[32]=0x80000000;for(let e=33;e<63;++e)Xr[e]=0x80000000+(e-32<<23);Xr[63]=0xc7800000;const Zr=new W(64);for(let e=1;e<64;++e)e!==32&&(Zr[e]=1024);function Y(e){let t=e>>10;return Jr[0]=Yr[Zr[t]+(e&1023)]+Xr[t],qr[0]}function X(e){let t=+e;return pn(t)||t===0?0:Nn(t)}function Qr(e){let t=X(e);return t<0?0:t<dn?t:dn}function $r(e,t){if(!Dr(e))throw G(`This is not an object`);let n=e.constructor;if(n===void 0)return t;if(!Dr(n))throw G(Gt);return n[mn]??t}function ei(e){if(Mr(e))return!1;try{return Ln(e,0,0),!1}catch{}return!0}function ti(e,t){let n=pn(e),r=pn(t);if(n&&r)return 0;if(n)return 1;if(r||e<t)return-1;if(e>t)return 1;if(e===0&&t===0){let n=xn(e,0),r=xn(t,0);if(!n&&r)return-1;if(n&&!r)return 1}return 0}const ni=new gr;function ri(e){return yr(ni,e)||!Fn(e)&&Rr(e)}function Z(e){if(!ri(e))throw G(`This is not a Float16Array object`)}function ii(e,t){let n=ri(e),r=kr(e);if(!n&&!r)throw G(`Species constructor didn't return TypedArray object`);if(typeof t==`number`){let r;if(n){let t=Q(e);r=U(t)}else r=U(e);if(r<t)throw G(`Derived constructor created TypedArray object which was too small length`)}if(Ar(e))throw G(Jt)}function Q(e){let t=vr(ni,e);if(t!==void 0){if(ei(H(t)))throw G(Kt);return t}let n=e.buffer;if(ei(n))throw G(Kt);let r=$t($,[n,e.byteOffset,e.length],e.constructor);return vr(ni,r)}function ai(e){let t=U(e),n=[];for(let r=0;r<t;++r)n[r]=Y(e[r]);return n}const oi=new fr;for(let e of on(V)){if(e===hn)continue;let t=nn(V,e);B(t,`get`)&&typeof t.get==`function`&&mr(oi,t.get)}const si=bn({get(e,t,n){return Ir(t)&&B(e,t)?Y(tn(e,t)):hr(oi,Cn(e,t))?tn(e,t):tn(e,t,n)},set(e,t,n,r){return Ir(t)&&B(e,t)?sn(e,t,J(n)):sn(e,t,n,r)},getOwnPropertyDescriptor(e,t){if(Ir(t)&&B(e,t)){let n=nn(e,t);return n.value=Y(n.value),n}return nn(e,t)},defineProperty(e,t,n){return Ir(t)&&B(e,t)&&B(n,`value`)&&(n.value=J(n.value)),en(e,t,n)}});var $=class e{constructor(e,t,n){let r;if(ri(e))r=$t(W,[Q(e)],new.target);else if(Dr(e)&&!Nr(e)){let t,n;if(kr(e)){if(t=e,n=U(e),ei(H(e)))throw G(Kt);if(Ar(e))throw G(Jt);let i=new Pn(n*2);r=$t(W,[i],new.target)}else{let i=e[z];if(i!=null&&typeof i!=`function`)throw G(Yt);i==null?(t=e,n=Qr(t.length)):Pr(e)?(t=e,n=e.length):(t=[...e],n=t.length),r=$t(W,[n],new.target)}for(let e=0;e<n;++e)r[e]=J(t[e])}else r=$t(W,arguments,new.target);let i=new ln(r,si);return br(ni,i,r),i}static from(t,...n){let r=this;if(!an(r,Lr))throw G(Wt);if(r===e){if(ri(t)&&n.length===0){let n=Q(t),r=new W(H(n),er(n),U(n));return new e(H(Qn(r)))}if(n.length===0)return new e(H(rr(t,J)));let r=n[0],i=n[1];return new e(H(rr(t,function(e,...t){return J(R(r,this,[e,...Cr(t)]))},i)))}let i,a,o=t[z];if(o!=null&&typeof o!=`function`)throw G(Yt);if(o!=null)Pr(t)?(i=t,a=t.length):Fr(t)?(i=t,a=U(t)):(i=[...t],a=i.length);else{if(t==null)throw G(qt);i=_n(t),a=Qr(i.length)}let s=new r(a);if(n.length===0)for(let e=0;e<a;++e)s[e]=i[e];else{let e=n[0],t=n[1];for(let n=0;n<a;++n)s[n]=R(e,t,[i[n],n])}return s}static of(...t){let n=this;if(!an(n,Lr))throw G(Wt);let r=t.length;if(n===e){let n=new e(r),i=Q(n);for(let e=0;e<r;++e)i[e]=J(t[e]);return n}let i=new n(r);for(let e=0;e<r;++e)i[e]=t[e];return i}keys(){Z(this);let e=Q(this);return Wn(e)}values(){Z(this);let e=Q(this);return Er((function*(){for(let t of Gn(e))yield Y(t)})())}entries(){Z(this);let e=Q(this);return Er((function*(){for(let[t,n]of Kn(e))yield[t,Y(n)]})())}at(e){Z(this);let t=Q(this),n=U(t),r=X(e),i=r>=0?r:n+r;if(!(i<0||i>=n))return Y(t[i])}with(t,n){Z(this);let r=Q(this),i=U(r),a=X(t),o=a>=0?a:i+a,s=+n;if(o<0||o>=i)throw dr(Zt);let c=new W(H(r),er(r),U(r)),l=new e(H(Qn(c))),u=Q(l);return u[o]=J(s),l}map(t,...n){Z(this);let r=Q(this),i=U(r),a=n[0],o=$r(r,e);if(o===e){let n=new e(i),o=Q(n);for(let e=0;e<i;++e){let n=Y(r[e]);o[e]=J(R(t,a,[n,e,this]))}return n}let s=new o(i);ii(s,i);for(let e=0;e<i;++e){let n=Y(r[e]);s[e]=R(t,a,[n,e,this])}return s}filter(t,...n){Z(this);let r=Q(this),i=U(r),a=n[0],o=[];for(let e=0;e<i;++e){let n=Y(r[e]);R(t,a,[n,e,this])&&On(o,n)}let s=new($r(r,e))(o);return ii(s),s}reduce(e,...t){Z(this);let n=Q(this),r=U(n);if(r===0&&t.length===0)throw G(Xt);let i,a;t.length===0?(i=Y(n[0]),a=1):(i=t[0],a=0);for(let t=a;t<r;++t)i=e(i,Y(n[t]),t,this);return i}reduceRight(e,...t){Z(this);let n=Q(this),r=U(n);if(r===0&&t.length===0)throw G(Xt);let i,a;t.length===0?(i=Y(n[r-1]),a=r-2):(i=t[0],a=r-1);for(let t=a;t>=0;--t)i=e(i,Y(n[t]),t,this);return i}forEach(e,...t){Z(this);let n=Q(this),r=U(n),i=t[0];for(let t=0;t<r;++t)R(e,i,[Y(n[t]),t,this])}find(e,...t){Z(this);let n=Q(this),r=U(n),i=t[0];for(let t=0;t<r;++t){let r=Y(n[t]);if(R(e,i,[r,t,this]))return r}}findIndex(e,...t){Z(this);let n=Q(this),r=U(n),i=t[0];for(let t=0;t<r;++t){let r=Y(n[t]);if(R(e,i,[r,t,this]))return t}return-1}findLast(e,...t){Z(this);let n=Q(this),r=U(n),i=t[0];for(let t=r-1;t>=0;--t){let r=Y(n[t]);if(R(e,i,[r,t,this]))return r}}findLastIndex(e,...t){Z(this);let n=Q(this),r=U(n),i=t[0];for(let t=r-1;t>=0;--t){let r=Y(n[t]);if(R(e,i,[r,t,this]))return t}return-1}every(e,...t){Z(this);let n=Q(this),r=U(n),i=t[0];for(let t=0;t<r;++t)if(!R(e,i,[Y(n[t]),t,this]))return!1;return!0}some(e,...t){Z(this);let n=Q(this),r=U(n),i=t[0];for(let t=0;t<r;++t)if(R(e,i,[Y(n[t]),t,this]))return!0;return!1}set(e,...t){Z(this);let n=Q(this),r=X(t[0]);if(r<0)throw dr(Zt);if(e==null)throw G(qt);if(Ar(e))throw G(Jt);if(ri(e))return qn(Q(this),Q(e),r);if(kr(e)&&ei(H(e)))throw G(Kt);let i=U(n),a=_n(e),o=Qr(a.length);if(r===1/0||o+r>i)throw dr(Zt);for(let e=0;e<o;++e)n[e+r]=J(a[e])}reverse(){Z(this);let e=Q(this);return Jn(e),this}toReversed(){Z(this);let t=Q(this),n=new W(H(t),er(t),U(t)),r=new e(H(Qn(n))),i=Q(r);return Jn(i),r}fill(e,...t){Z(this);let n=Q(this);return Yn(n,J(e),...Cr(t)),this}copyWithin(e,t,...n){Z(this);let r=Q(this);return Xn(r,e,t,...Cr(n)),this}sort(e){Z(this);let t=Q(this),n=e===void 0?ti:e;return Zn(t,(e,t)=>n(Y(e),Y(t))),this}toSorted(t){Z(this);let n=Q(this);if(t!==void 0&&typeof t!=`function`)throw new G(`The comparison function must be either a function or undefined`);let r=t===void 0?ti:t,i=new W(H(n),er(n),U(n)),a=new e(H(Qn(i))),o=Q(a);return Zn(o,(e,t)=>r(Y(e),Y(t))),a}slice(t,n){Z(this);let r=Q(this),i=$r(r,e);if(i===e){let i=new W(H(r),er(r),U(r));return new e(H(Qn(i,t,n)))}let a=U(r),o=X(t),s=n===void 0?a:X(n),c;c=o===-1/0?0:o<0?a+o>0?a+o:0:a<o?a:o;let l;l=s===-1/0?0:s<0?a+s>0?a+s:0:a<s?a:s;let u=l-c>0?l-c:0,d=new i(u);if(ii(d,u),u===0)return d;if(ei(H(r)))throw G(Kt);let f=0;for(;c<l;)d[f]=Y(r[c]),++c,++f;return d}subarray(t,n){Z(this);let r=Q(this),i=$r(r,e),a=new W(H(r),er(r),U(r)),o=$n(a,t,n),s=new i(H(o),er(o),U(o));return ii(s),s}indexOf(e,...t){Z(this);let n=Q(this),r=U(n),i=X(t[0]);if(i===1/0)return-1;i<0&&(i+=r,i<0&&(i=0));for(let t=i;t<r;++t)if(B(n,t)&&Y(n[t])===e)return t;return-1}lastIndexOf(e,...t){Z(this);let n=Q(this),r=U(n),i=t.length>=1?X(t[0]):r-1;if(i===-1/0)return-1;i>=0?i=i<r-1?i:r-1:i+=r;for(let t=i;t>=0;--t)if(B(n,t)&&Y(n[t])===e)return t;return-1}includes(e,...t){Z(this);let n=Q(this),r=U(n),i=X(t[0]);if(i===1/0)return!1;i<0&&(i+=r,i<0&&(i=0));let a=pn(e);for(let t=i;t<r;++t){let r=Y(n[t]);if(a&&pn(r)||r===e)return!0}return!1}join(e){Z(this);let t=ai(Q(this));return Dn(t,e)}toLocaleString(...e){Z(this);let t=ai(Q(this));return kn(t,...Cr(e))}get[hn](){if(ri(this))return`Float16Array`}};yn($,`BYTES_PER_ELEMENT`,{value:2}),yn($,Lr,{}),cn($,Vn);const ci=$.prototype;yn(ci,`BYTES_PER_ELEMENT`,{value:2}),yn(ci,z,{value:ci.values,writable:!0,configurable:!0}),cn(ci,V);const li=/* @__PURE__ */ new WeakMap;function ui(e,t){let n=li.get(e);n||(n=/* @__PURE__ */ new Map,li.set(e,n));let r=n.get(t);if(!r){let i=e.createShaderModule({label:`oidn/webnn/input-pack/${t}`,code:gi(t)}),a=e.createShaderModule({label:`oidn/webnn/output-unpack`,code:_i()});r={input:e.createComputePipeline({label:`oidn/webnn/input-pack/${t}`,layout:`auto`,compute:{module:i,entryPoint:`main`}}),output:e.createComputePipeline({label:`oidn/webnn/output-unpack`,layout:`auto`,compute:{module:a,entryPoint:`main`}})},n.set(t,r)}return r}function di(e,t){return Math.ceil(e/t)*t}function fi(e,t,n,r){let i=e.createBuffer({label:t,size:di(n.byteLength,4),usage:r,mappedAtCreation:!0});return new Uint8Array(i.getMappedRange()).set(new Uint8Array(n.buffer,n.byteOffset,n.byteLength)),i.unmap(),i}function pi(e,t,n){let r=new Uint32Array(di(n.length,4));return r.set(n),fi(e,t,r,GPUBufferUsage.UNIFORM)}function mi(e,t,n,r){return!!e?.[t]?.[n]?.dataTypes?.includes?.(r)}function hi(e,t){if(t===`fp16`&&e.desc.dataType===`Float16`||t===`fp32`&&e.desc.dataType===`Float32`)return new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength);let n=e.desc.dataType===`Float32`?new Float32Array(e.data.buffer,e.data.byteOffset,e.data.byteLength/4):new $(e.data.buffer,e.data.byteOffset,e.data.byteLength/2),r=t===`fp16`?new $(n):new Float32Array(n);return new Uint8Array(r.buffer,r.byteOffset,r.byteLength)}function gi(e){let t=Array.from({length:e},(e,t)=>`@group(0) @binding(${t}) var<storage, read> input${t}: array<vec4<f32>>;`).join(`
`),n=Array.from({length:e},(e,t)=>{let n=t*3;return`if (channel < ${n+3}u) {
      return input${t}[pixel][channel - ${n}u];
    }`}).join(`
  `);return`enable f16;
struct Params { width: u32, height: u32, channels: u32, padding: u32 }
${t}
@group(0) @binding(${e}) var<storage, read_write> outputData: array<f16>;
@group(0) @binding(${e+1}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${n}
  return 0.0;
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.channels) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let outputIndex = (gid.z * params.height + gid.y) * params.width + gid.x;
  outputData[outputIndex] = f16(readChannel(pixel, gid.z));
}
`}function _i(){return`enable f16;
struct Params { width: u32, height: u32, padding0: u32, padding1: u32 }
@group(0) @binding(0) var<storage, read> inputData: array<f16>;
@group(0) @binding(1) var<storage, read_write> outputData: array<vec4<f32>>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let pixel = gid.y * params.width + gid.x;
  let plane = params.width * params.height;
  outputData[pixel] = vec4<f32>(
    f32(inputData[pixel]),
    f32(inputData[plane + pixel]),
    f32(inputData[plane * 2u + pixel]),
    0.0
  );
}
`}function vi(e,t){if(t===`fp32`)throw Error(`OIDN WebNN GPU interop currently requires FP16 exportable tensors`);if(!e.features.has(`shader-f16`))throw Error(`OIDN WebNN requires shader-f16 on the shared GPUDevice`);return`fp16`}function yi(e,t,n){return n===`relu`?e.relu(t):t}var bi=class{_device;_model;precision;support;_context;_builderConstructor;_shapeCache=/* @__PURE__ */ new Map;_shapePromises=/* @__PURE__ */ new Map;_retiredExecutions=/* @__PURE__ */ new Set;_pendingCreationCount=0;_shapeCacheSize;_clock=0;_inputPipeline;_outputPipeline;_resources=new Ve;_disposed=!1;constructor(e,t,n={}){this._device=e,this._model=t,this.precision=vi(e,n.precision??`auto`),this._shapeCacheSize=Math.max(1,n.shapeCacheSize??2),this.support={available:!1,fp16Conv:!1,gpuInterop:!1};let r=ui(e,t.inputChannels/3);this._inputPipeline=r.input,this._outputPipeline=r.output}async prepare(){if(this._disposed)throw Error(`OIDN WebNN executor is disposed`);let e=globalThis.navigator?.ml,t=globalThis.MLGraphBuilder;if(!e?.createContext||typeof t!=`function`)throw this.support.reason=`WebNN is not exposed by this browser`,Error(this.support.reason);this._builderConstructor=t;try{try{this._context=await e.createContext({deviceType:`gpu`,powerPreference:`high-performance`})}catch{this._context=await e.createContext({deviceType:`gpu`})}if(this._resources.track(`ml-context`,this._context),this._disposed)throw Error(`OIDN WebNN executor is disposed`);if(typeof this._context.createExportableTensor!=`function`||typeof this._context.exportToGPU!=`function`)throw this.support.reason=`WebNN WebGPU tensor interop is unavailable`,Error(this.support.reason);let t=this._context.opSupportLimits?.()??{};if(this.support.fp16Conv=mi(t,`conv2d`,`input`,`float16`)&&mi(t,`conv2d`,`filter`,`float16`)&&mi(t,`conv2d`,`output`,`float16`),!this.support.fp16Conv)throw this.support.reason=`WebNN does not support FP16 conv2d`,Error(this.support.reason);let n,r;try{n=this._resources.track(`ml-tensor`,await this._context.createExportableTensor({dataType:`float16`,shape:[4]},this._device)),r=this._resources.track(`gpu-buffer`,await this._context.exportToGPU(n)),this.support.gpuInterop=!0}catch(e){throw this.support.reason=`WebNN FP16 WebGPU interop failed: ${String(e)}`,Error(this.support.reason)}finally{this._releaseBuffer(r),this._releaseTensor(n)}this.support.available=!0}catch(e){throw this._releaseContext(),e}}_constant(e,t){return e.constant({dataType:`float16`,shape:[...t.desc.dims]},hi(t,this.precision))}async _createExecution(e,t){if(this._disposed)throw Error(`OIDN WebNN executor is disposed`);let n=new this._builderConstructor(this._context),r=/* @__PURE__ */ new Map,i=/* @__PURE__ */ new Map;r.set(this._model.spec.input,n.input(`input`,{dataType:`float16`,shape:[1,this._model.inputChannels,t,e]})),i.set(this._model.spec.input,[this._model.inputChannels,t,e]);for(let e of this._model.spec.nodes){let t,a;if(e.op===`conv2d`){let o=i.get(e.input),s=this._model.convTensors.get(e.id);t=yi(n,n.conv2d(r.get(e.input),this._constant(n,s.weight),{bias:this._constant(n,s.bias),padding:[1,1,1,1],inputLayout:`nchw`,filterLayout:`oihw`}),e.activation),a=[s.outputChannels,o[1],o[2]]}else if(e.op===`maxPool2d`){let o=i.get(e.input);t=n.maxPool2d(r.get(e.input),{windowDimensions:[2,2],strides:[2,2],padding:[0,o[1]%2,0,o[2]%2],layout:`nchw`}),a=[o[0],Math.ceil(o[1]/2),Math.ceil(o[2]/2)]}else if(e.op===`upsample2d`){let o=i.get(e.input);t=n.resample2d(r.get(e.input),{mode:`nearest-neighbor`,axes:[2,3],scales:[2,2]}),a=[o[0],o[1]*2,o[2]*2]}else{let o=e.inputs.map(e=>i.get(e));if(o.some(e=>e[1]!==o[0][1]||e[2]!==o[0][2]))throw Error(`WebNN concat ${e.id} has mismatched spatial shapes`);t=n.concat(e.inputs.map(e=>r.get(e)),1),a=[o.reduce((e,t)=>e+t[0],0),o[0][1],o[0][2]]}r.set(e.id,t),i.set(e.id,a)}let a,o,s,c,l,u;try{return a=this._resources.track(`ml-graph`,await n.build({output:r.get(this._model.spec.output)})),o=this._resources.track(`ml-tensor`,await this._context.createExportableTensor({dataType:`float16`,shape:[1,this._model.inputChannels,t,e],writable:!0},this._device)),s=this._resources.track(`ml-tensor`,await this._context.createExportableTensor({dataType:`float16`,shape:[1,this._model.outputChannels,t,e],readable:!0},this._device)),c=this._resources.track(`gpu-buffer`,this._device.createBuffer({label:`oidn/webnn/output/${e}x${t}`,size:e*t*4*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})),l=this._resources.track(`gpu-buffer`,pi(this._device,`oidn/webnn/input/${e}x${t}`,[e,t,this._model.inputChannels])),u=this._resources.track(`gpu-buffer`,pi(this._device,`oidn/webnn/output/${e}x${t}`,[e,t])),{graph:a,inputTensor:o,outputTensor:s,outputBuffer:c,inputUniform:l,outputUniform:u,width:e,height:t,lastUsed:++this._clock}}catch(e){throw this._releaseBuffer(u),this._releaseBuffer(l),this._releaseBuffer(c),this._releaseTensor(s),this._releaseTensor(o),this._releaseGraph(a),e}}async _execution(e,t){let n=`${e}x${t}`,r=this._shapeCache.get(n);if(!r){let i=this._shapePromises.get(n);i||(i=(async()=>{this._pendingCreationCount++;try{return await this._createExecution(e,t)}finally{this._pendingCreationCount--}})(),this._shapePromises.set(n,i));try{if(r=await i,this._disposed)throw this._destroyExecution(r),Error(`OIDN WebNN executor is disposed`);this._shapeCache.set(n,r)}finally{this._shapePromises.get(n)===i&&this._shapePromises.delete(n)}if(this._shapeCache.size>this._shapeCacheSize){let e=[...this._shapeCache.entries()].filter(([e])=>e!==n).sort((e,t)=>e[1].lastUsed-t[1].lastUsed)[0];e&&(this._shapeCache.delete(e[0]),this._retireExecution(e[1]))}}return r.lastUsed=++this._clock,r}async prewarm(e){for(let t of e)await this._execution(t.width,t.height)}async execute(e,t,n){let r=this._model.inputChannels/3;if(e.length!==r)throw Error(`OIDN WebNN expected ${r} input buffers, got ${e.length}`);let i=await this._execution(t,n),a=this._resources.track(`gpu-buffer`,await this._context.exportToGPU(i.inputTensor));try{let o=e.map((e,t)=>({binding:t,resource:{buffer:e}}));o.push({binding:r,resource:{buffer:a}}),o.push({binding:r+1,resource:{buffer:i.inputUniform}});let s=this._device.createBindGroup({label:`oidn/webnn/input-bindings`,layout:this._inputPipeline.getBindGroupLayout(0),entries:o}),c=this._device.createCommandEncoder({label:`oidn/webnn/input-pack`}),l=c.beginComputePass();l.setPipeline(this._inputPipeline),l.setBindGroup(0,s),l.dispatchWorkgroups(Math.ceil(t/8),Math.ceil(n/8),this._model.inputChannels),l.end(),this._device.queue.submit([c.finish()])}finally{this._releaseBuffer(a)}this._context.dispatch(i.graph,{input:i.inputTensor},{output:i.outputTensor});let o=this._resources.track(`gpu-buffer`,await this._context.exportToGPU(i.outputTensor));try{let e=this._device.createBindGroup({label:`oidn/webnn/output-bindings`,layout:this._outputPipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:{buffer:i.outputBuffer}},{binding:2,resource:{buffer:i.outputUniform}}]}),r=this._device.createCommandEncoder({label:`oidn/webnn/output-unpack`}),a=r.beginComputePass();a.setPipeline(this._outputPipeline),a.setBindGroup(0,e),a.dispatchWorkgroups(Math.ceil(t/8),Math.ceil(n/8)),a.end(),this._device.queue.submit([r.finish()])}finally{this._releaseBuffer(o)}return i.outputBuffer}async executeCPU(e,t,n){let r=await this._execution(t,n),i=t*n,a=new $(i*this._model.inputChannels);for(let t=0;t<i;t++)for(let n=0;n<this._model.inputChannels;n++)a[n*i+t]=e[t*this._model.inputChannels+n];this._context.writeTensor(r.inputTensor,a),this._context.dispatch(r.graph,{input:r.inputTensor},{output:r.outputTensor});let o=new $(await this._context.readTensor(r.outputTensor)),s=new Float32Array(i*this._model.outputChannels);for(let e=0;e<i;e++)for(let t=0;t<this._model.outputChannels;t++)s[e*this._model.outputChannels+t]=o[t*i+e];return s}_destroyExecution(e){this._releaseGraph(e.graph),this._releaseTensor(e.inputTensor),this._releaseTensor(e.outputTensor),this._releaseBuffer(e.outputBuffer),this._releaseBuffer(e.inputUniform),this._releaseBuffer(e.outputUniform)}_retireExecution(e){this._retiredExecutions.add(e),this._device.queue.onSubmittedWorkDone().catch(()=>void 0).then(()=>{this._retiredExecutions.delete(e),this._destroyExecution(e)})}_releaseBuffer(e){this._resources.release(`gpu-buffer`,e,()=>e.destroy())}_releaseTensor(e){this._resources.release(`ml-tensor`,e,()=>e.destroy())}_releaseGraph(e){this._resources.release(`ml-graph`,e,()=>e.destroy?.())}_releaseContext(){this._resources.release(`ml-context`,this._context,()=>this._context.destroy?.())}getResourceInfo(){return this._resources.snapshot(this._pendingCreationCount+this._retiredExecutions.size)}dispose(){if(!this._disposed){this._disposed=!0;for(let e of this._shapeCache.values())this._destroyExecution(e);this._shapeCache.clear();for(let e of this._retiredExecutions)this._destroyExecution(e);this._retiredExecutions.clear(),this._shapePromises.clear(),this._releaseContext()}}};function xi(e,t){return Math.ceil(e/t)*t}function Si(e){return e.data instanceof GPUBuffer||e.data instanceof GPUTexture}var Ci=class{_device;_aux;_hdr;_hdrTransfer;_dataProcessGPU;_nativeExecutor;_webNNExecutor;_modelSpec;_inputChannels;_engine;_dynamicTileController;_lastExecution;_profileNextImage=!1;_lastImageProfile;_activeExecutionFailures=/* @__PURE__ */ new Set;_deviceLostObserved=!1;_deviceLostSettled=!1;_deviceLostReason;constructor(e,t,n={}){this._aux=n.aux||!1,this._hdr=n.hdr||!1,this._hdrTransfer=n.hdrTransfer??`pu`,this._engine=n.engine??`auto`;let r=De(e,n.modelSpec??Te(e));this._modelSpec=r.spec,this._inputChannels=r.inputChannels;let i=this._aux?9:3;if(r.inputChannels!==i)throw Error(`OIDN model expects ${r.inputChannels} input channels, but aux=${this._aux} provides ${i}`);this._dynamicTileController=new _e(n.maxTileSize??512,n.dynamicTile),this._device=t,this._observeDeviceLoss(),this._engine===`webnn`?this._webNNExecutor=new bi(this._device,r,{precision:n.precision}):this._nativeExecutor=new Ut(this._device,r,{precision:n.precision,kernel:n.kernel,gemm:n.gemm,subgroupMatrix:n.subgroupMatrix})}getDevice(){return this._device}async prepare(){if(this._webNNExecutor){await this._webNNExecutor.prepare();let e=xi(this._modelSpec.receptiveField/2,16),t=[this._dynamicTileController.tileSize,this._dynamicTileController.minTileSize];await this._webNNExecutor.prewarm([...new Set(t)].map(t=>({width:t+2*e,height:t+2*e})))}else await this._nativeExecutor.prepare()}async prepareForImage(e,t,n={}){let r=xi(this._modelSpec.receptiveField/2,16),i=n.tileOverlap===void 0?r:xi(Math.max(0,n.tileOverlap),16),a=me(e,t,n.wholeImage?xi(Math.max(e,t),16):this._dynamicTileController.tileSize,i),o=[...new Map(a.tiles.map(({input:e})=>[`${e.width}x${e.height}`,{width:e.width,height:e.height}])).values()];await this._webNNExecutor?.prewarm(o),this._nativeExecutor?.prewarm(o)}getRuntimeInfo(){return{configuredEngine:this._engine,gpuEngine:this._webNNExecutor?`webnn`:`wgsl`,precision:(this._webNNExecutor??this._nativeExecutor).precision,kernel:this._nativeExecutor?{configured:this._nativeExecutor.kernelSetting,gemm:this._nativeExecutor.gemm,maxSpatialInputBlocks:this._nativeExecutor.maxSpatialInputBlocks,subgroupsAvailable:this._nativeExecutor.subgroupsAvailable,subgroupMatrix:this._nativeExecutor.subgroupMatrix}:void 0,webnn:this._webNNExecutor?.support,resources:(this._webNNExecutor??this._nativeExecutor).getResourceInfo(),model:this._modelSpec.id,modelFamily:this._modelSpec.family,inputChannels:this._inputChannels,hdrTransfer:this._hdrTransfer,dynamicTile:{enabled:this._dynamicTileController.enabled,currentTileSize:this._dynamicTileController.tileSize,minTileSize:this._dynamicTileController.minTileSize,maxTileSize:this._dynamicTileController.maxTileSize,targetTileTimeMs:this._dynamicTileController.targetTileTimeMs},lastExecution:this._lastExecution,activeExecutionCount:this._activeExecutionFailures.size}}_observeDeviceLoss(){if(this._activeExecutionFailures??=/* @__PURE__ */ new Set,this._deviceLostObserved)return;this._deviceLostObserved=!0;let e=this._device.lost;if(!e)return;let t=e=>{if(this._deviceLostSettled)return;this._deviceLostSettled=!0,this._deviceLostReason=e;let t=[...this._activeExecutionFailures];this._activeExecutionFailures.clear();for(let n of t)n(e)};e.then(e=>t(/* @__PURE__ */ Error(`WebGPU device lost: ${e.message}`)),t)}_registerExecutionFailure(e){return this._observeDeviceLoss(),this._activeExecutionFailures.add(e),this._deviceLostSettled&&(this._activeExecutionFailures.delete(e),queueMicrotask(()=>e(this._deviceLostReason))),()=>this._activeExecutionFailures.delete(e)}profileNextExecution(){return!this._nativeExecutor||!this._device.features.has(`timestamp-query`)?!1:(this._profileNextImage=!0,!0)}getLastExecutionProfile(){return this._lastImageProfile?Promise.resolve(this._lastImageProfile):void 0}_processImageData(e,t,n,r){let i=e.data,a=i.length/4,o=this._aux?9:3,s=new Float32Array(a*o);if(t&&!n||n&&!t)throw Error(`Normal map and albedo map are both required`);if(t&&n&&(t.width!==n.width||t.height!==n.height||e.width!==t.width||e.height!==t.height))throw Error(`Image size mismatch`);let c=t?.data,l=n?.data,u=c instanceof Float32Array?1:255,d=l instanceof Float32Array?1:255;for(let e=0;e<i.length;e+=4){let t=e/4*o;for(let n=0;n<3;n++)r?s[t+n]=i[e+n]:s[t+n]=i[e+n]/255,c&&(s[t+n+3]=c[e+n]/u),l&&(s[t+n+6]=l[e+n]/d)}return s}_processCPUTile(e,t,n,r,i,a){let o=Math.min(n.width,r-n.x),s=Math.min(n.height,i-n.y),c=o*t,l=new Float32Array(c*s);for(let i=0;i<s;i++){let a=((i+n.y)*r+n.x)*t;l.set(e.subarray(a,a+c),i*c)}let u=1;if(a&&(u=re({data:l,channels:t}),l=ne({data:l,channels:t,inputScale:u,transfer:this._hdrTransfer})),o!==n.width||s!==n.height){let e=n.width*t,r=new Float32Array(e*n.height);for(let t=0;t<s;t++){let n=t*c;r.set(l.subarray(n,n+c),t*e)}l=r}return{tileData:l,inputScale:u}}_writeTile(e,t,n,r,i,a){let{data:o,width:s}=e,c=n.x-t.x,l=n.y-t.y;for(let t=0;t<n.height;t++)for(let u=0;u<n.width;u++){let d=((t+l)*i+u+c)*3,f=((t+n.y)*s+(u+n.x))*4;for(let e=0;e<3;e++)a?o[f+e]=r[d+e]:o[f+e]=Math.min(Math.max(r[d+e]*255,0),255);e.data[f+3]=a?1:255}}async _executeTile(e,t,n,r,i,a,o,s,c){let l=this._aux?9:3,u=new se(r.input.x,r.input.y,r.input.width,r.input.height),d=new se(r.output.x,r.output.y,r.output.width,r.output.height),f=u.width,p=u.height,m=this._device;if(!(e instanceof Float32Array)){let t=this._dataProcessGPU??=new le(m,s,this._hdrTransfer),n=this._nativeExecutor,r=n?m.createCommandEncoder({label:`oidn/tile`}):void 0,{color:l,albedo:h,normal:g}=e;t.setImageSize(a,o),t.setInputTile(u),i&&t.copyInputDataToOutput(l,r);let _;if(n&&r&&l instanceof GPUBuffer&&(!this._aux||h instanceof GPUBuffer&&g instanceof GPUBuffer))t.forwardPacked(r,this._aux?[l,h,g]:[l],n.packedInputBuffer(f,p),n.precision,a,o,u,c);else{let e=t.forward(a,o,u,l,this._aux?h:void 0,this._aux?g:void 0,c,r);_=this._aux?[e.color,e.albedo,e.normal]:[e.color]}if(n&&r)return t.setOutputTile(d,u),n.executeTile(r,_,f,p,e=>t.inverse(e,l,r));let v=await this._webNNExecutor.execute(_,f,p);return t.setOutputTile(d,u),t.inverse(v,l)}let{tileData:h,inputScale:g}=this._processCPUTile(e,l,u,a,o,s),_=await(this._webNNExecutor??this._nativeExecutor).executeCPU(h,f,p);s&&(_=D({data:_,channels:3,inputScale:g,transfer:this._hdrTransfer})),this._writeTile(n,u,d,_,u.width,s);for(let e=0;e<d.height;e++)for(let r=0;r<d.width;r++){let i=(e*d.width+r)*4,o=((e+d.y)*a+(r+d.x))*4;for(let e=0;e<4;e++)t.data[i+e]=n.data[o+e]}}tileExecute({color:e,albedo:t,normal:n,done:r,progress:i,denoiseAlpha:a,tileOverlap:o,wholeImage:s,scheduling:c=`event-loop`,error:l}){if(this._aux&&(!t||!n))throw Error(`Normal map and albedo map are both required`);if(!this._aux&&(t||n))throw Error(`Normal map and albedo map are not required`);let u=e.width,d=e.height,f=this._dynamicTileController.tileSize,p=s?xi(Math.max(u,d),16):f,m=xi(this._modelSpec.receptiveField/2,16),h=me(u,d,p,o===void 0?m:xi(Math.max(0,o),16)),g=h.tiles.length>1&&this._dynamicTileController.enabled,_=this._hdr||!1,v;Si(e)||(v=this._processImageData(e,t,n,_));function y(e,t){return _?{data:new Float32Array(e*t*4),width:e,height:t}:new ImageData(e,t)}let b=Si(e)?void 0:y(u,d),x=`active`,S,C,w=()=>!1,T=()=>typeof performance>`u`?Date.now():performance.now(),E=T(),ee=[],te=this._profileNextImage===!0;this._profileNextImage=!1;let ne=/* @__PURE__ */ new Map,D=()=>{S!==void 0&&(clearTimeout(S),S=void 0),C!==void 0&&typeof cancelAnimationFrame<`u`&&(cancelAnimationFrame(C),C=void 0)},re=e=>{console.error(`OIDN error callback failed`,e)},ie=e=>{if(x===`active`){if(x=`settled`,D(),w(),l)try{Promise.resolve(l(e)).catch(re)}catch(e){re(e)}else console.error(`OIDN execution failed`,e)}},ae=e=>{if(c===`event-loop`||typeof requestAnimationFrame>`u`)S=setTimeout(()=>{S=void 0,e()},0);else{let t=()=>{D(),e()};C=requestAnimationFrame(t),S=setTimeout(t,100)}},oe=async o=>{if(x!==`active`)return;let s=h.tiles[o],c=Si(e)?void 0:y(s.output.width,s.output.height),l=T();te&&this._nativeExecutor.profileNextExecution();let f=await this._executeTile(Si(e)?{color:e.data,albedo:t?.data,normal:n?.data}:v,c,b,s,o===0&&h.tiles.length>1,u,d,_,a);if(x!==`active`)return;let p=this._device.queue.onSubmittedWorkDone().then(T);if(p.catch(()=>void 0),te){let e=await this._nativeExecutor.getLastExecutionProfile();for(let t of e?.layers??[])ne.set(t.id,(ne.get(t.id)??0)+t.durationMs)}if(x!==`active`)return;let m=b||{data:f,width:u,height:d};if(i&&await i(m,c,new se(s.output.x,s.output.y,s.output.width,s.output.height),o,h.tiles.length),x!==`active`)return;let S=o+1<h.tiles.length,C=await p;if(ee.push(C-l),x===`active`){if(S)ae(()=>{x===`active`&&oe(o+1).catch(ie)});else{let e=[...ee].sort((e,t)=>e-t),t=Math.floor(e.length/2),n=e.length%2?e[t]:(e[t-1]+e[t])/2;if(this._lastExecution={width:u,height:d,tileCount:h.tiles.length,tileColumns:h.columns,tileRows:h.rows,tileOverlap:h.overlap,inputPixelCount:h.inputPixelCount,inputShapeCount:h.inputShapeCount,durationMs:T()-E,tileTimeMs:{min:e[0],median:n,mean:e.reduce((e,t)=>e+t,0)/e.length,max:e[e.length-1]}},g&&this._dynamicTileController.observe(ee),w(),te){let e=[...ne].map(([e,t])=>({id:e,durationMs:t}));this._lastImageProfile={totalMs:e.reduce((e,t)=>e+t.durationMs,0),layers:e}}await r(m),x===`active`&&(x=`settled`)}}};return w=this._registerExecutionFailure(ie),oe(0).catch(ie),()=>{x===`active`&&(x=`aborted`,D(),w())}}dispose(){this._dataProcessGPU?.dispose(),this._nativeExecutor?.dispose(),this._webNNExecutor?.dispose()}};async function wi(){if(!navigator.gpu)throw Error(`WebGPU is not available`);let e=await navigator.gpu.requestAdapter({powerPreference:`high-performance`});if(!e)throw Error(`No WebGPU adapter is available`);let t={},n=[];e.features.has(`timestamp-query`)&&n.push(`timestamp-query`),e.features.has(`bgra8unorm-storage`)&&n.push(`bgra8unorm-storage`),e.features.has(`shader-f16`)&&n.push(`shader-f16`);for(let t of[`subgroups`,`chromium-experimental-subgroup-matrix`])e.features.has(t)&&n.push(t);t.requiredFeatures=n;let r=e.limits;return t.requiredLimits={maxComputeWorkgroupStorageSize:r.maxComputeWorkgroupStorageSize,maxComputeWorkgroupsPerDimension:r.maxComputeWorkgroupsPerDimension,maxStorageBufferBindingSize:r.maxStorageBufferBindingSize,maxBufferSize:r.maxBufferSize,maxComputeWorkgroupSizeX:r.maxComputeWorkgroupSizeX,maxComputeInvocationsPerWorkgroup:r.maxComputeInvocationsPerWorkgroup},e.requestDevice(t)}async function Ti(e,t,n){let i=t?.device??await wi(),a=new Ci(r(e),i,n);return await a.prepare(),a}async function Ei(e,t,n){return fetch(e).then(e=>e.arrayBuffer()).then(e=>Ti(e,t,n))}export{Ei as initUNetFromURL};