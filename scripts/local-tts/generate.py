# Runs on the GPU desktop. Makes every take listed in jobs.json that does not exist yet.
import json,sys,time,torch,soundfile as sf,os
from omnivoice import OmniVoice
jobs=json.load(open(sys.argv[1],encoding='utf8')); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
REF=json.load(open('refs.json',encoding='utf8'))
m=OmniVoice.from_pretrained('oddadmix/lahgtna-omnivoice-v2',device_map='cuda:0',dtype=torch.float16)
prompts={k:m.create_voice_clone_prompt(ref_audio=f'refs/{k}.wav',ref_text=t) if hasattr(m,'create_voice_clone_prompt') else None for k,t in REF.items()}
t0=time.time(); B=4
jobs=[j for j in jobs if not os.path.exists(f"{out}/{j['id']}.wav")]
jobs.sort(key=lambda j:len(j['text']))
for i in range(0,len(jobs),B):
    b=jobs[i:i+B]; torch.manual_seed(1000+i)
    kw=dict(text=[j['text'] for j in b],language=['apc']*len(b),num_step=32)
    if prompts[b[0]['ref']] is not None: kw['voice_clone_prompt']=[prompts[j['ref']] for j in b]
    else: kw.update(ref_audio=[f"refs/{j['ref']}.wav" for j in b],ref_text=[REF[j['ref']] for j in b])
    if any('speed' in j for j in b): kw['speed']=[j.get('speed',1.0) for j in b]
    for j,a in zip(b,m.generate(**kw)): sf.write(f"{out}/{j['id']}.wav",a,24000)
print('generated',len(jobs),'in',round(time.time()-t0),'s; peak GB',torch.cuda.max_memory_allocated()/1e9)
