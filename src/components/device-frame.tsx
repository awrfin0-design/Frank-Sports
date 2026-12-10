import { type ReactNode, useEffect } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { ScreenProvider } from '@/hooks/use-screen';
import { useChrome } from '@/store/chrome';
import { font, useTheme } from '@/theme';

/**
 * Web-only presentation wrapper. On a desktop browser the app renders inside a
 * phone-sized frame with a simulated status bar and home indicator, so a
 * reviewer sees exactly what the phone build looks like. On phones (and in the
 * native builds) this is a no-op.
 */
const PHONE = { width: 393, height: 852 };
const INSETS = { top: 54, bottom: 30, left: 0, right: 0 };

/** Spread onto a View: becomes a data-rally attribute on web, used by the CSS below. */
const tag = (k: string) => ({ dataSet: { rally: k } }) as object;

const STAGE_CSS = `
[data-rally=stage]{overflow:hidden;background:radial-gradient(120% 80% at 50% 20%,#18201b 0%,#0A0E0C 60%,#050706 100%);perspective:1400px}
[data-rally=glow]{position:absolute;left:50%;top:45%;width:620px;height:620px;margin:-310px 0 0 -310px;border-radius:50%;
  background:radial-gradient(circle,rgba(217,242,74,.20) 0%,rgba(217,242,74,0) 65%);filter:blur(10px);animation:rallyPulse 6s ease-in-out infinite;pointer-events:none}
[data-rally=floor]{position:absolute;left:-50%;right:-50%;bottom:-35%;height:75%;pointer-events:none;transform:perspective(500px) rotateX(72deg);transform-origin:50% 0;
  background-image:linear-gradient(rgba(217,242,74,.22) 2px,transparent 2px),linear-gradient(90deg,rgba(217,242,74,.22) 2px,transparent 2px);
  background-size:120px 120px;animation:rallyFloor 3s linear infinite;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 35%,#000 100%);mask-image:linear-gradient(to bottom,transparent 0%,#000 35%,#000 100%)}
[data-rally=float]{animation:rallyFloat 6s ease-in-out infinite;transform-style:preserve-3d}
[data-rally=stage]:has([data-rally=tilt]:hover) [data-rally=float]{animation-play-state:paused}
[data-rally=tilt]{transform-style:preserve-3d;transition:transform .7s cubic-bezier(.2,.8,.2,1);
  transform:rotateY(var(--rally-ry,0deg)) rotateX(var(--rally-rx,0deg));
  animation:rallyIn 1.6s cubic-bezier(.16,1,.3,1) 3.1s backwards}
[data-rally=tilt]:hover{transform:none}
[data-rally=glare]{position:absolute;inset:0;border-radius:64px;pointer-events:none;z-index:2000;mix-blend-mode:screen;transition:opacity .5s;
  background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.10) 45%,transparent 60%);
  background-size:250% 250%;background-position:var(--rally-gx,50%) 50%}
[data-rally=tilt]:hover [data-rally=glare]{opacity:0}
[data-rally=shadow]{position:absolute;left:50%;bottom:-70px;width:300px;height:40px;margin-left:-150px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(0,0,0,.75),transparent);animation:rallyShadow 6s ease-in-out infinite;pointer-events:none}
[data-rally=ball]{position:absolute;width:26px;height:26px;border-radius:50%;pointer-events:none;
  background:radial-gradient(circle at 35% 30%,#f0ff8a,#D9F24A 45%,#9fb52a);box-shadow:0 0 30px rgba(217,242,74,.5);
  animation:rallyOrbit 9s linear infinite;left:50%;top:50%}
@keyframes rallyIn{0%{opacity:0;transform:translateY(120px) rotateX(35deg) rotateY(-40deg) rotateZ(-6deg) scale(.7)}
  60%{opacity:1}100%{opacity:1;transform:rotateY(var(--rally-ry,0deg)) rotateX(var(--rally-rx,0deg))}}
@keyframes rallyFloat{0%,100%{transform:translateY(-8px)}50%{transform:translateY(8px)}}
@keyframes rallyShadow{0%,100%{transform:scale(.85);opacity:.6}50%{transform:scale(1);opacity:.9}}
@keyframes rallyPulse{0%,100%{opacity:.7;transform:scale(1)}50%{opacity:1;transform:scale(1.08)}}
@keyframes rallyFloor{from{background-position:0 0}to{background-position:0 120px}}
@keyframes rallyOrbit{0%{transform:translate(-50%,-50%) rotate(0deg) translateX(290px) rotate(0deg) scale(1)}
  25%{transform:translate(-50%,-50%) rotate(90deg) translateX(290px) rotate(-90deg) scale(.6)}
  50%{transform:translate(-50%,-50%) rotate(180deg) translateX(290px) rotate(-180deg) scale(.45)}
  75%{transform:translate(-50%,-50%) rotate(270deg) translateX(290px) rotate(-270deg) scale(.6)}
  100%{transform:translate(-50%,-50%) rotate(360deg) translateX(290px) rotate(-360deg) scale(1)}}
#rally-loader{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;flex-direction:column;
  background:radial-gradient(120% 90% at 50% 40%,#18201b 0%,#0A0E0C 55%,#030403 100%);perspective:900px;overflow:hidden;
  animation:rlOut .9s cubic-bezier(.7,0,.2,1) 2.9s forwards;font-family:Inter,system-ui,sans-serif}
#rally-loader .court{position:absolute;left:50%;top:58%;width:520px;height:900px;margin-left:-260px;transform-origin:50% 0;
  transform:rotateX(74deg);border:3px solid rgba(217,242,74,.55);box-shadow:0 0 40px rgba(217,242,74,.15) inset;
  animation:rlCourt 1.4s cubic-bezier(.16,1,.3,1) both}
#rally-loader .court:before{content:"";position:absolute;left:12%;right:12%;top:0;bottom:0;border-left:2px solid rgba(217,242,74,.4);border-right:2px solid rgba(217,242,74,.4)}
#rally-loader .court:after{content:"";position:absolute;left:12%;right:12%;top:28%;height:0;border-top:2px solid rgba(217,242,74,.4)}
#rally-loader .net{position:absolute;left:50%;top:58%;width:560px;height:46px;margin:-46px 0 0 -280px;
  background:repeating-linear-gradient(90deg,rgba(255,255,255,.14) 0 2px,transparent 2px 10px),repeating-linear-gradient(0deg,rgba(255,255,255,.14) 0 2px,transparent 2px 10px);
  border-top:4px solid #F2F4EF;animation:rlFade .8s ease .5s both}
#rally-loader .ballwrap{position:absolute;left:50%;top:78%;width:0;height:0;animation:rlBallX 2.6s linear .3s both}
#rally-loader .ball{position:absolute;width:54px;height:54px;margin:-54px 0 0 -27px;border-radius:50%;
  background:radial-gradient(circle at 35% 30%,#f4ff9a,#D9F24A 45%,#8fa323);box-shadow:0 0 50px rgba(217,242,74,.55);
  animation:rlBounce .65s cubic-bezier(.3,0,.7,1) .3s 4 alternate both}
#rally-loader .ball:before,#rally-loader .ball:after{content:"";position:absolute;inset:6px;border-radius:50%;border:3px solid rgba(255,255,255,.85);clip-path:inset(0 60% 0 0)}
#rally-loader .ball:after{clip-path:inset(0 0 0 60%)}
#rally-loader .bshadow{position:absolute;width:60px;height:14px;margin:-7px 0 0 -30px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.8),transparent);
  animation:rlShadow .65s cubic-bezier(.3,0,.7,1) .3s 4 alternate both}
#rally-loader .word{position:relative;display:flex;gap:6px;margin-top:-260px;transform-style:preserve-3d}
#rally-loader .word span{display:inline-block;font-weight:800;font-size:92px;letter-spacing:-4px;color:#F2F4EF;
  text-shadow:0 1px 0 #c9cec8,0 2px 0 #aeb3ad,0 3px 0 #949993,0 4px 0 #7a7f79,0 6px 0 #5f645e,0 18px 30px rgba(0,0,0,.6);
  transform-origin:50% 100%;animation:rlLetter .9s cubic-bezier(.2,1.4,.4,1) both}
#rally-loader .word span.dot{color:#D9F24A}
#rally-loader .bar{position:relative;width:220px;height:4px;border-radius:2px;background:rgba(255,255,255,.1);margin-top:28px;overflow:hidden;animation:rlFade .5s ease .4s both}
#rally-loader .bar i{position:absolute;inset:0;background:#D9F24A;transform-origin:0 50%;animation:rlBar 2.3s cubic-bezier(.6,0,.2,1) .5s both;box-shadow:0 0 12px #D9F24A}
#rally-loader .tag{margin-top:14px;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#7d8680;animation:rlFade .6s ease .9s both}
@keyframes rlCourt{from{transform:rotateX(90deg) translateY(300px);opacity:0}to{transform:rotateX(74deg);opacity:1}}
@keyframes rlFade{from{opacity:0}to{opacity:1}}
@keyframes rlBallX{0%{transform:translate(-300px,0)}100%{transform:translate(300px,0)}}
@keyframes rlBounce{from{transform:translateY(-190px) scale(.9)}to{transform:translateY(0) scale(1.05,.92)}}
@keyframes rlShadow{from{transform:scale(.35);opacity:.3}to{transform:scale(1.1);opacity:1}}
@keyframes rlLetter{from{opacity:0;transform:rotateX(-100deg) translateY(40px)}to{opacity:1;transform:none}}
@keyframes rlBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes rlOut{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.6);filter:blur(8px);visibility:hidden}}
@media (prefers-reduced-motion: reduce){#rally-loader,#rally-loader *{animation-duration:.01s!important;animation-delay:0s!important}}
@media (prefers-reduced-motion: reduce){[data-rally]{animation:none!important;transition:none!important}}
`;

function useStageEffects() {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const style = document.createElement('style');
    style.textContent = STAGE_CSS;
    document.head.appendChild(style);
    const loader = document.createElement('div');
    loader.id = 'rally-loader';
    const letters = 'RALLY'.split('').map((c, i) => `<span style="animation-delay:${0.35 + i * 0.09}s">${c}</span>`).join('');
    loader.innerHTML =
      `<div class="court"></div><div class="ballwrap"><div class="bshadow"></div><div class="ball"></div></div><div class="net"></div>` +
      `<div class="word">${letters}<span class="dot" style="animation-delay:0.85s">.</span></div>` +
      `<div class="bar"><i></i></div><div class="tag">Find a court · Find a partner</div>`;
    document.body.appendChild(loader);
    const done = window.setTimeout(() => loader.remove(), 3900);
    const root = document.documentElement;
    const onMove = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      root.style.setProperty('--rally-ry', `${(nx * 24).toFixed(2)}deg`);
      root.style.setProperty('--rally-rx', `${(-ny * 16).toFixed(2)}deg`);
      root.style.setProperty('--rally-gx', `${(50 + nx * 80).toFixed(1)}%`);
    };
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      style.remove();
      window.clearTimeout(done);
      loader.remove();
    };
  }, []);
}

function isRealPhone() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 500;
}

export function DeviceFrame({ children }: { children: ReactNode }) {
  const win = useWindowDimensions();
  const framed = Platform.OS === 'web' && !isRealPhone();
  useStageEffects();
  if (!framed) return <>{children}</>;

  // The screen always keeps true iPhone proportions; the whole device is scaled
  // (CSS zoom keeps pointer coordinates consistent) to fit small windows.
  const screen = PHONE;
  const scale = Math.min(1, (win.width - 40) / (PHONE.width + 20), (win.height - 70) / (PHONE.height + 20));

  return (
    <View style={styles.stage} {...tag('stage')}>
      <View {...tag('floor')} />
      <View {...tag('glow')} />
      <View {...tag('ball')} />
      <View
        style={[
          { width: screen.width + 20, height: screen.height + 20 },
          // @ts-expect-error web-only CSS property
          { zoom: scale },
        ]}
        {...tag('float')}>
        <View {...tag('shadow')} />
        <View style={[styles.phone, { width: screen.width + 20, height: screen.height + 20 }]} {...tag('tilt')}>
          <View style={[styles.screen, screen]}>
            <SafeAreaInsetsContext.Provider value={INSETS}>
              <SafeAreaFrameContext.Provider value={{ x: 0, y: 0, ...screen }}>
                <ScreenProvider value={screen}>{children}</ScreenProvider>
                <StatusBarMock />
                <View pointerEvents="none" style={styles.homeIndicatorWrap}>
                  <HomeIndicator />
                </View>
              </SafeAreaFrameContext.Provider>
            </SafeAreaInsetsContext.Provider>
          </View>
          <View {...tag('glare')} />
        </View>
      </View>
    </View>
  );
}

function StatusBarMock() {
  const { scheme } = useTheme();
  const light = useChrome((s) => s.lightContent) ?? scheme === 'dark';
  const c = light ? '#FFFFFF' : '#0D1311';
  return (
    <View pointerEvents="none" style={styles.status}>
      <Text style={[font('600'), { fontSize: 16, color: c, width: 90, textAlign: 'center' }]}>9:41</Text>
      <View style={styles.island} />
      <View style={{ width: 90, alignItems: 'center' }}>
        <Svg width={68} height={13} viewBox="0 0 68 13">
          <Rect x="0" y="8" width="3" height="5" rx="1" fill={c} />
          <Rect x="5" y="5.5" width="3" height="7.5" rx="1" fill={c} />
          <Rect x="10" y="3" width="3" height="10" rx="1" fill={c} />
          <Rect x="15" y="0.5" width="3" height="12.5" rx="1" fill={c} />
          <Path
            d="M31 3.2a9.6 9.6 0 0 1 12.6 0l-1.3 1.4a7.7 7.7 0 0 0-10 0Zm2.4 2.6a6 6 0 0 1 7.8 0l-1.3 1.4a4.1 4.1 0 0 0-5.2 0Zm3.9 4.6 1.8-1.9a2.4 2.4 0 0 0-3.6 0Z"
            fill={c}
          />
          <Rect x="44" y="1.5" width="21" height="10" rx="3" stroke={c} strokeOpacity={0.4} fill="none" />
          <Rect x="46" y="3.5" width="15" height="6" rx="1.5" fill={c} />
          <Rect x="66" y="5" width="1.6" height="3.5" rx="0.8" fill={c} fillOpacity={0.4} />
        </Svg>
      </View>
    </View>
  );
}

function HomeIndicator() {
  const { scheme } = useTheme();
  return (
    <View
      style={[styles.homeIndicator, { backgroundColor: scheme === 'dark' ? '#FFFFFF' : '#0D1311' }]}
    />
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A0E0C',
    padding: 20,
  },
  phone: {
    borderRadius: 64,
    padding: 10,
    backgroundColor: '#1B201D',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    boxShadow: '0 40px 120px rgba(217,242,74,0.10), 0 30px 60px rgba(0,0,0,0.6)',
  },
  screen: {
    borderRadius: 54,
    overflow: 'hidden',
  },
  status: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    zIndex: 1000,
  },
  island: { width: 124, height: 36, borderRadius: 20, backgroundColor: '#000' },
  homeIndicatorWrap: { position: 'absolute', bottom: 8, left: 0, right: 0, alignItems: 'center', zIndex: 1000 },
  homeIndicator: { width: 136, height: 5, borderRadius: 3, opacity: 0.85 },
});
