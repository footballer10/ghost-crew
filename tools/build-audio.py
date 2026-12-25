# Makes public/audio from downloaded packs (see CREDITS.md) plus a few sounds synthesised here. python3 tools/build-audio.py <folder>
import subprocess as sp, sys, os, numpy as np, wave
S=sys.argv[1]; O='public/audio/'; R=44100; F='ffmpeg -v error -y '
def ff(i,o,f,br): sp.run(f'ffmpeg -v error -y -i "{i}" -map 0:a -map_metadata -1 -af "{f}" -b:a {br} "{o}"',shell=True,check=True)
jobs=[]
for n,i in dict(stealth='x_tm/Trouble Makers Pack/Trouble Makers (Loopable).wav',stealth2='italian.ogg',chase='chase.mp3',title='velvet.mp3',plan='x_squirrel/SL_loop.mp3').items(): ff(f'{S}/{i}',f'{O}music/{n}.mp3','loudnorm=I=-18:TP=-2',"112k")
a='x_100-CC0-SFX_0/'; m='x_100-CC0-wood-metal-SFX/'; r='x_rpg/'; b='x_sfx_100_v2/sfx100v2_'; k='x_kenney_interfaceSounds/Audio/'; st='x_steps/footsteps/'
P=dict(open=a+'door_01.ogg',shut=a+'door_close_02.ogg',clunk=m+'metal_slam_01.ogg',unlock=m+'lock_open_01.ogg',keys=m+'keys_03.ogg',tick=k+'tick_002.ogg',tock=k+'click_005.ogg',safe=m+'metal_open_01.ogg',lever=b+'switch_01.ogg',power=a+'machine_03.ogg',take=r+'item_gem_02.ogg',coins=r+'item_coins_02.ogg',paper=a+'paper_02.ogg',drop=m+'wood_hit_04.ogg',thud=m+'wood_hit_01.ogg',metal=m+'metal_hit_02.ogg',glass='glass.wav',crash=m+'wood_breaking_01.ogg',rubble=r+'stones_01.ogg',bonk=a+'hit_03.ogg',whoosh=b+'air_01.ogg',whoosh2=b+'air_02.ogg',vent=m+'metal_sheet_02.ogg',lift=a+'bell_01.ogg',bark='dog.wav',ui_move=k+'tick_001.ogg',ui_ok=k+'select_003.ogg',ui_back=k+'back_002.ogg',ui_bad=k+'error_004.ogg',star=k+'confirmation_002.ogg',ring=a+'bell_03.ogg',alarm='alarm.ogg',hide=a+'wooded_box_open.ogg',card=k+'switch_004.ogg')
for n,i in P.items(): jobs.append((f'{S}/{i}',n))
for mat,src in dict(tile='tile',wood='wood',soft='grass',metal='metal',out='gravel').items():
  for j in range(4): jobs.append((f'{S}/{st}{src}/{j}.ogg',f'st_{mat}{j}'))
for i,n in jobs: ff(i,f'{O}sfx/{n}.mp3','aformat=channel_layouts=mono,silenceremove=start_periods=1:start_threshold=-50dB,atrim=0:3,loudnorm=I=-20:TP=-2:LRA=7,aresample=44100','72k')
# ---- made here ----
t=lambda d: np.arange(int(R*d))/R
def save(n,x):
  x=x/np.max(np.abs(x))*.8; w=wave.open('/tmp/x.wav','wb'); w.setparams((1,2,R,0,'NONE','')); w.writeframes((x*32767).astype('<i2').tobytes()); w.close(); sp.run(F+f'-i /tmp/x.wav -b:a 80k {O}sfx/{n}.mp3',shell=True,check=True)
def note(f,d,h,dec): x=t(d); return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*dec*(1+.35*k)) for k,a in h.items())
def mix(*p):
  n=max(int(o*R)+len(x) for o,x in p); z=np.zeros(n)
  for o,x in p: z[int(o*R):int(o*R)+len(x)]+=x
  return z
VB={1:1,4:.35,10:.08}; PZ={1:1,2:.6,3:.4,4:.2,5:.12}
def brass(f,d):
  x=t(d); e=np.minimum(1,x/.03)*np.exp(-x*2.2); br=1+5*np.minimum(1,x/.06)*np.exp(-x*5); v=1+.004*np.sin(2*np.pi*5.5*x); return sum(np.sin(2*np.pi*f*k*np.cumsum(v)/R)*np.exp(-k/br)/1 for k in range(1,14))*e
save('huh',mix((0,note(330,.5,PZ,9)),(.12,note(466,.7,PZ,7))))
save('spot',mix(*[(0,brass(f,.9)) for f in (155.6,185,233,277.2,370)],(0,note(60,.5,{1:2},9))))
save('meh',mix((0,note(392,.4,PZ,9)),(.14,note(311,.6,PZ,8))))
save('broken',mix((0,brass(233,.35)),(.22,brass(207,.35)),(.44,brass(185,.9))))
save('win',mix(*[(i*.09,note(f,1.6,VB,2.4)) for i,f in enumerate((293.7,370,440,554,659,880))],*[(.62,brass(f,1.4)*.35) for f in (146.8,220,277.2,370,493.9)]))
save('handoff',mix((0,note(587,.9,VB,4)),(.09,note(880,1.2,VB,3.4))))
save('catch',mix((0,note(659,.9,VB,4)),(.08,note(988,1,VB,3.4)),(.16,note(1318,1.2,VB,3.2))))
x=t(.6); save('rewind',np.sin(2*np.pi*np.cumsum(300+1500*(x/.6)**2)/R)*.4*np.minimum(1,x/.05)*np.minimum(1,(.6-x)/.05)*(np.sin(2*np.pi*28*x)>0)+np.random.default_rng(1).normal(0,.12,len(x)))
x=t(.4); save('hack',np.sign(np.sin(2*np.pi*np.cumsum(np.repeat([880,1175,988,1480,1760],len(x)//5+1)[:len(x)])/R))*np.exp(-x*3)); save('hacked',mix((0,note(1175,.3,{1:1,2:.3},12)),(.08,note(1760,.6,{1:1,2:.3},8))))
x=t(.35); save('honk',(np.sign(np.sin(2*np.pi*440*x))+np.sign(np.sin(2*np.pi*554*x)))*np.minimum(1,x/.01)*np.minimum(1,(.35-x)/.03)); save('zap',np.random.default_rng(2).normal(0,1,len(x))*np.exp(-x*9)*np.sin(2*np.pi*120*x)+np.sin(2*np.pi*(2400-5000*x)*x)*np.exp(-x*8)*.5)
x=t(3); save('steam',np.random.default_rng(5).normal(0,1,len(x))*np.exp(-x*2))
# little voices: a buzzy tone through two vowel filters, one file per syllable
def voice(f0,f1,f2,d,rise=0):
  x=t(d); ph=np.cumsum(f0*(1+rise*x/d+.02*np.sin(2*np.pi*6*x)))/R; s=2*(ph%1)-1; y=np.zeros(len(x))
  for f,bw,g in ((f1,90,1),(f2,140,.7),(2700,250,.25)):
    q=np.exp(-np.pi*bw/R); c=2*q*np.cos(2*np.pi*f/R); a1=a2=0; o=np.zeros(len(x))
    for i in range(len(x)): v=s[i]*(1-q)+c*a1-q*q*a2; a2=a1; a1=v; o[i]=v
    y+=o*g
  return y*np.minimum(1,x/.02)*np.minimum(1,(d-x)/.05)
for i,(f1,f2) in enumerate(((750,1150),(400,1900),(500,900),(320,2200),(600,1500))): save(f'v{i}',voice(150,f1,f2,.12))
save('vhuh',voice(125,560,1050,.32,.55)); save('vhey',voice(170,480,1850,.38,-.3)); save('vscream',voice(420,800,1400,.7,.35)); save('vyawn',voice(120,620,1100,1.2,-.4))
