import * as T from "three";

// Bake small contact shadows in path coordinates, keeping the footprints of
// static geometry independent of the moving directional shadow camera.
export function trailMaterial(
  soil: T.Texture,
  rock: T.Texture,
  noise: T.Texture,
  center: (z: number) => number,
) {
  const width = 512,
    height = 4096;
  const pixels = new Uint8Array(width * height).fill(255);
  const ao = new T.DataTexture(pixels, width, height, T.RedFormat);
  ao.magFilter = T.LinearFilter;
  ao.minFilter = T.LinearMipmapLinearFilter;
  ao.generateMipmaps = true;
  ao.needsUpdate = true;
  function shade(x: number, z: number, r: number, density: number) {
    const u = ((x - center(z)) / 32 + 0.5) * width - 0.5,
      v = ((z + 246) / 258) * height - 0.5;
    const size = r * 16;
    for (
      let j = Math.max(0, Math.floor(v - size));
      j <= Math.min(height - 1, v + size);
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor(u - size));
        i <= Math.min(width - 1, u + size);
        i++
      ) {
        const f = Math.max(
          0,
          1 - ((i - u) ** 2 + (j - v) ** 2) / (size * size),
        );
        pixels[j * width + i] *= 1 - f * f * density;
      }
    }
  }
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    map: soil,
    bumpMap: soil,
    bumpScale: 0.036,
    roughness: 0.82,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: noise };
    s.uniforms.basalt = { value: rock };
    s.uniforms.contact = { value: ao };
    s.vertexShader =
      "varying vec3 wp;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwp=position;",
      );
    s.fragmentShader =
      "uniform sampler2D grit,basalt,contact; varying vec3 wp;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec2 p=wp.xz;
    float side=p.x-8.*sin(p.y/24.);
    float light=texture2D(contact,vec2(side/32.+.5,(p.y+246.)/258.)).r;
    float broad=texture2D(grit,p*.0014).r;
    float tuft=texture2D(grit,p*.006).r;
    float speck=texture2D(grit,p*.041).r;
    float grain=texture2D(grit,p*.21).r;
    float coast=1.-smoothstep(8.,23.,min(abs(p.y+40.),min(abs(p.y+100.),abs(p.y+155.))));
    float sand=smoothstep(7.,14.,abs(side)+3.*(broad-.5)+(tuft-.5)*1.2)*coast;
    float beachWet=1.-smoothstep(-.29,-.06,wp.y+tuft*.042);
    vec2 stoneUV=mat2(.74,-.66,.66,.74)*p*vec2(.27,.42)+.016*(tuft-.5);
    vec3 stone=texture2D(basalt,stoneUV).rgb;
    vec3 dirt=texture2D(map,mat2(.8,-.6,.6,.8)*p*.42).rgb;
    float strata=smoothstep(.625,.75,broad*.55+tuft*.35+speck*.1+stone.g*.47);
    float shoulder=smoothstep(.75,3.65,abs(side+.47*sin(p.y*.73))+1.85*(tuft-.5)+1.4*(speck-.5));
    float moss=smoothstep(.48,.68,.5*shoulder+.28*tuft+.28*speck+.14*grain);
    vec3 path=mix(diffuseColor.rgb,dirt*vec3(1.4,1.24,1.05),.52*smoothstep(.24,.65,tuft));
    path=mix(path,stone*vec3(.87,.91,.95),strata);
    vec3 lichen=(.25+stone.g*3.8+dirt.g*2.2)*vec3(.096,.154,.035);
    path=mix(path,lichen,moss*.89);
    float wet=smoothstep(.64,.84,.56*(1.-tuft)+.31*broad+.13*speck)*(1.-moss);
    path*=mix(1.,.51,wet);
    vec3 sandColor=vec3(.68,.49,.27)*(.49+.4*grain+.26*tuft)*mix(1.,.47,beachWet);
    diffuseColor.rgb=mix(path,sandColor,sand)*light*(.72+.52*speck+.21*grain);
  `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.29,mix(wet,beachWet,sand));
  `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
    float relief=mix(mix(diffuseColor.g*.036,stone.g*.065,strata),grain*.0013,sand);
    normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(relief),dFdy(relief)),faceDirection);
  `,
        );
  };
  return { material, shade };
}
