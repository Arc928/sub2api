#version 300 es
precision highp float;

uniform vec2 panel;
uniform vec4 portrait; // CSS pixels: left, top, width, height
uniform ivec2 grid;
uniform bool foreground;
uniform float clock;
uniform sampler2D poses;
uniform vec4 head;     // gaze x/y, tilt, vertical offset
uniform vec4 motion;   // left hair, right hair, forelock, pendant
uniform vec4 body;     // compression, hop, listening, eyelids
uniform vec3 mouth;    // previous pose, next pose, transition

out vec2 local;
flat out vec2 halfSize;
flat out vec4 color;

// Each instance is one fixed LED. Only its lit length and color change.
float signal(vec2 center) {
  float depth = 9. / (8. + clamp(center.y / panel.y, 0., 1.));
  vec2 p = vec2((center.x - panel.x * .5) / panel.y * depth, 17.6 * (depth - 1.)) / .85;
  float t = clock * .6;
  float drift = .55 * sin(dot(p, vec2(.207, .369)) + .13 * t)
              + .30 * sin(dot(p, vec2(-.518, .266)) - .09 * t);
  // Four travelling waves, with a second harmonic for sharper crests.
  const vec4 turns = vec4(0., -.95, .78, 1.62);
  const vec4 k = 6.2831853 / vec4(2.6, 1.7, 1.12, .76);
  vec4 phase = vec4(0., 2.3, 4.1, 1.1) + drift * vec4(.6, .9, 1.2, 1.5)
             - k * (cos(turns) * p.x + sin(turns) * p.y) - sqrt(9.81 * k) * (.35 * t);
  vec4 wave = cos(phase);
  float height = dot(wave + .27 * (2. * wave * wave - 1.), vec4(1., .75, .5, .3));
  return clamp(.5 + height / (2. * 2.55 * 1.27 * .85), 0., 1.);
}

float vignette(vec2 point, vec2 center, vec2 radii, float core) {
  return smoothstep(core, 1., length((point - center) / radii));
}

void backgroundSlat(vec2 center) {
  float level = signal(center);
  float glint = .25 * pow(smoothstep(.6, 1., level), 2.);
  vec2 uv = center / panel;
  bool stacked = portrait.x < panel.x * .5;
  float copyMask = stacked ? vignette(uv, vec2(.5,.30), vec2(.80,.45), .30)
                           : vignette(uv, vec2(.25,.5), vec2(.55,.75), .30);
  float baseMask = vignette(uv, vec2(stacked ? .5 : .82, 1.), stacked ? vec2(.45,.4) : vec2(.32,.7), .20);
  float light = clamp(pow(level, 1.2) + glint * .8, .045, 1.);
  color = vec4(mix(vec3(.23,.51,.87), vec3(.49,.98,.95), 1.4 * glint), .6 * light * copyMask * baseMask);
  halfSize = vec2(3., 9. * mix(.15, 1., level));
}

vec2 turn(vec2 p, vec2 pivot, float angle) {
  float c = cos(angle), s = sin(angle);
  return pivot + mat2(c,-s,s,c) * (p - pivot);
}

// Inverse skinning: sample the moving illustration through a stationary grid.
vec2 sourceAt(vec2 uv) {
  vec2 anchor = vec2(.5, 1.);
  float breath = .0045 * (1. + sin(clock * 6.2831853 / 3.6));
  vec2 stretch = vec2(1. + body.x + breath * .7 * smoothstep(.62,.95,uv.y), 1. - body.x + breath);
  vec2 p = anchor + (uv - anchor + vec2(0.,body.y)) / stretch;
  float neck = 1. - smoothstep(.64,.86,p.y);
  p = turn(p, vec2(.47,.78), head.z * neck);
  p -= neck * (head.xy * vec2(.012,.008) + vec2(0.,head.w));
  p -= head.xy * vec2(.014,.01) * (1. - vignette(p, vec2(.46,.56), vec2(.25,.20), .45));
  float left = (1. - smoothstep(.12,.32,p.x)) * smoothstep(.36,.80,p.y) * (1. - smoothstep(.78,.88,p.y));
  float right = smoothstep(.72,.90,p.x) * smoothstep(.46,.92,p.y) * (1. - smoothstep(.86,.97,p.y));
  p.x -= dot(vec2(left, right), motion.xy);
  float tuft = (1. - smoothstep(.02,.15,p.y)) * (1. - smoothstep(.03,.17,abs(p.x - .47)));
  p = turn(p, vec2(.50,.15), motion.z * tuft);
  float pendant = 1. - vignette(p, vec2(.44,.855), vec2(.09,.105), .52);
  return turn(p, vec2(.44,.775), motion.w * pendant);
}

vec4 samplePose(vec2 uv, float frame) {
  return textureLod(poses, vec2((uv.x + frame) * .25, uv.y), 0.);
}

void portraitSlat(vec2 center) {
  vec2 uv = (center - portrait.xy) / portrait.zw;
  vec2 p = sourceAt(uv);
  halfSize = vec2(1.5, 3.);
  if (p.x < .005 || p.x > .995 || p.y < 0. || p.y > 1.) {
    color = vec4(0.);
    return;
  }
  // Atlas: neutral, listening, smiling with closed eyes, open mouth.
  vec4 pixel = samplePose(p, 0.);
  if (p.y > .44 && p.y < .625) {
    pixel = mix(pixel, samplePose(p, 1.), body.z);
    pixel = mix(pixel, samplePose(p, 2.), body.w);
  } else if (p.y >= .625 && p.y < .73) {
    pixel = mix(samplePose(p, mouth.x), samplePose(p, mouth.y), mouth.z);
  }
  float alpha = pixel.a * (1. - smoothstep(.95, 1.01, uv.y));
  halfSize.y *= .55 + .45 * alpha;
  float scan = 1.8 * fract(clock / 9.) - .4;
  float shine = .4 * max(0., 1. - abs(dot(uv, vec2(.7,.3)) - scan) / .05);
  // The source palette is already tinted. Restore straight RGB after filtering.
  vec3 rgb = pixel.rgb / max(.001, pixel.a);
  color = vec4(mix(rgb, vec3(1.), shine), alpha < .1 ? 0. : min(1., alpha * 1.05));
}

void main() {
  vec2 index = vec2(gl_InstanceID % grid.x, gl_InstanceID / grid.x) + .5 - .5 * vec2(grid);
  vec2 center;
  if (foreground) {
    center = portrait.xy + .5 * portrait.zw + index * vec2(4., 7.);
    portraitSlat(center);
  } else {
    center = .5 * panel + index * vec2(9., 21.);
    backgroundSlat(center);
  }
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  local = corner * (halfSize + .5);
  gl_Position = vec4(((center + local) / panel - .5) * vec2(2., -2.), 0., 1.);
}
