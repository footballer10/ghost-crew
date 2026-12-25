// One shading model for the whole world: three's standard material plus our two light pictures.
import * as THREE from 'three';
export const U = {
  uLM: { value: null as THREE.Texture | null }, uDyn: { value: null as THREE.Texture | null }, uMap: { value: new THREE.Vector4(1, 1, 1, 1) }, uRefl: { value: null as THREE.Texture | null }, uRes: { value: new THREE.Vector2(1, 1) }, uReflOn: { value: 0 }, uTime: { value: 0 }, uAlarm: { value: 0 }, uFill: { value: new THREE.Color(.05, .07, .13) },
};
const VP = `varying vec3 vW; varying vec3 vWN; varying vec4 vCol; uniform vec4 uMap;`;
const VB = `#include <project_vertex>
  vec4 wp_ = vec4(transformed,1.); vec3 wn_ = objectNormal;
  #ifdef USE_INSTANCING
    wp_ = instanceMatrix*wp_; wn_ = mat3(instanceMatrix)*wn_;
  #endif
  wp_ = modelMatrix*wp_; vW = wp_.xyz; vWN = mat3(modelMatrix)*wn_; vCol = aCol;`;
const FP = `varying vec3 vW; varying vec3 vWN; varying vec4 vCol; uniform sampler2D uLM,uDyn,uRefl; uniform vec4 uMap; uniform vec2 uRes; uniform float uReflOn,uTime,uAlarm; uniform vec3 uFill;
#ifdef RIM
uniform vec3 uRim; uniform float uFlash;
#endif
float lum_(vec3 c){ return dot(c,vec3(.3,.6,.1)); }`;
export interface MatOpt { floor?: boolean; map?: THREE.Texture; rim?: THREE.Color; flash?: { value: number }; glass?: boolean; side?: THREE.Side; noShadow?: boolean }
export function worldMat(o: MatOpt = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, side: o.side ?? THREE.FrontSide, map: o.map ?? null });
  if (o.glass) { m.transparent = true; m.depthWrite = false; }
  const rim = { value: o.rim ?? new THREE.Color(0) }, flash = o.flash ?? { value: 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uRim: rim, uFlash: flash });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol;\n' + VP).replace('#include <project_vertex>', VB);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (o.rim ? '#define RIM\n' : '') + FP)
      .replace('#include <map_fragment>', `float code_ = vCol.a*255.; float gloss_ = code_<127.5 ? code_/127. : .25; float glow_ = code_<127.5 ? 0. : (code_-128.)/127.;
        vec3 alb_ = pow(vCol.rgb, vec3(2.2)); if(abs(code_-13.)<.6){ vec3 aw_=abs(vWN); float wu_=aw_.x>aw_.z?vW.z:vW.x; vec2 wp_=vec2(wu_*5.,vW.y*5.); vec2 wc_=fract(vec2(wp_.x+step(1.,mod(wp_.y,2.))*.5,wp_.y))-.5; float mo_=smoothstep(.34,.28,abs(wc_.x)*1.3+abs(wc_.y))-smoothstep(.2,.14,abs(wc_.x)*1.3+abs(wc_.y)); alb_*=1.+.16*mo_; }
        #ifdef USE_MAP
          vec4 tx_ = texture2D(map, vMapUv); alb_ *= pow(tx_.rgb, vec3(2.2)); gloss_ = tx_.a;
        #endif
        diffuseColor.rgb = alb_;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95,.22,gloss_);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 N_ = normalize(vWN); vec2 q_ = vW.xz + N_.xz*.24; vec2 uv_ = q_*uMap.xy; vec4 lm_ = texture2D(uLM, uv_); vec2 e_ = uMap.xy*.4;
        float gx_ = lum_(texture2D(uLM, uv_+vec2(e_.x,0.)).rgb)-lum_(texture2D(uLM, uv_-vec2(e_.x,0.)).rgb), gz_ = lum_(texture2D(uLM, uv_+vec2(0.,e_.y)).rgb)-lum_(texture2D(uLM, uv_-vec2(0.,e_.y)).rgb);
        vec2 dv_ = q_*uMap.xy; vec4 dy_ = texture2D(uDyn, dv_);
        vec3 L_ = normalize(vec3(gx_, .55*lum_(lm_.rgb)+.02, gz_)); float nl_ = dot(N_, L_);
        float hi_ = mix(1., .5, smoothstep(.7, 2.4, vW.y)); float ao_ = mix(lm_.a, 1., smoothstep(0., .5, vW.y)); float sh_ = mix(dy_.a, 1., smoothstep(.02, .3, vW.y));
        vec3 E_ = lm_.rgb*hi_*(.45+.75*max(0.,nl_)) + dy_.rgb*(.55+.45*max(0.,N_.y))*mix(1.,.45,smoothstep(.5,1.6,vW.y));
        E_ += uFill*(.6+.4*N_.y) ;
        reflectedLight.indirectDiffuse += E_*diffuseColor.rgb*ao_*sh_;
        vec3 Vw_ = normalize(cameraPosition-vW); float sp_ = pow(max(0.,dot(N_, normalize(L_+Vw_))), mix(8.,90.,gloss_))*gloss_*gloss_*.8; reflectedLight.indirectSpecular += lm_.rgb*sp_*ao_*sh_;
        ${o.floor ? `if(uReflOn>0.){ vec2 su_ = gl_FragCoord.xy/uRes; float fr_ = gloss_*gloss_*(.16+.5*pow(1.-max(0.,Vw_.y),2.)); vec2 bl_ = vec2(.0016,.0024)*(1.3-gloss_)*2.; vec3 rf_ = texture2D(uRefl,su_).rgb*.3+(texture2D(uRefl,su_+bl_).rgb+texture2D(uRefl,su_-bl_).rgb+texture2D(uRefl,su_+vec2(bl_.x,-bl_.y)).rgb+texture2D(uRefl,su_+vec2(-bl_.x,bl_.y)).rgb)*.175; reflectedLight.indirectSpecular += min(rf_,vec3(3.))*fr_*ao_; }` : ''}
        reflectedLight.indirectDiffuse += alb_*glow_*glow_*7.;
        #ifdef RIM
          float rm_ = pow(1.-max(0.,dot(N_,Vw_)), 2.6); reflectedLight.indirectDiffuse += uRim*rm_*(.35+.65*max(0.,N_.y+.4)); reflectedLight.indirectDiffuse += uFlash*(alb_+.12)*vec3(1.5);
        #endif
      `);
    if (o.glass) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float gf_ = pow(1.-abs(dot(normalize(vWN),normalize(cameraPosition-vW))),2.); diffuseColor.a = .1+.45*gf_; #include <opaque_fragment>`.replace('; #include', ';\n#include'));
  };
  m.customProgramCacheKey = () => ['w', !!o.floor, !!o.map, !!o.rim, !!o.glass].join(); return m;
}
/** three's own "color" attribute is reserved, so ours is called aCol. */
export function fix(g: THREE.BufferGeometry) { const c = g.getAttribute('color'); if (c) { g.setAttribute('aCol', c); g.deleteAttribute('color'); } return g; }
export function ghostMat(col: THREE.Color, op = { value: 1 }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { uC: { value: col }, uTime: U.uTime, uOp: op }, blending: THREE.NormalBlending,
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 aCol; varying vec3 vN,vV; varying float vY; varying vec3 vC;
void main(){
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vY=w.y; vN=normalize(mat3(modelMatrix)*objectNormal); vV=normalize(cameraPosition-w.xyz); vC=pow(aCol.rgb,vec3(2.2)); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uTime,uOp; varying vec3 vN,vV; varying float vY; varying vec3 vC;
void main(){ float f=pow(1.-max(0.,dot(normalize(vN),normalize(vV))),1.7); float l=dot(vC,vec3(.3,.6,.1)); float s=.93+.07*sin(vY*34.-uTime*5.); vec3 c=uC*(.05+.85*sqrt(l)+1.7*f)*s; gl_FragColor=vec4(c, (.55+.42*f)*uOp*smoothstep(-.05,.3,vY)); }` });
}
/** The part of a thief that is behind a wall or a desk, as a flat glow. Takes the brighter of itself and the picture, so overlapping limbs never pile up. */
export function xrayMat(col: THREE.Color, op = { value: 1 }): THREE.ShaderMaterial {
  const m = ghostMat(col, op); m.fragmentShader = 'uniform vec3 uC; uniform float uOp; varying vec3 vN,vV; void main(){ float f=pow(1.-max(0.,dot(normalize(vN),normalize(vV))),1.5); gl_FragColor=vec4(uC*(.2+.5*f)*uOp,1.); }';
  m.transparent = false; m.depthFunc = THREE.GreaterDepth; m.blending = THREE.CustomBlending; m.blendEquation = THREE.MaxEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; return m;
}
