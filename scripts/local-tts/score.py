# Runs on the GPU desktop. Listens to every take: Whisper for what is heard, a phoneme model for how it sounds.
import json,sys,re,torch,soundfile as sf,numpy as np,librosa,time
from transformers import WhisperForConditionalGeneration,WhisperProcessor,Wav2Vec2ForCTC,Wav2Vec2FeatureExtractor
from huggingface_hub import hf_hub_download
items=json.load(open(sys.argv[1],encoding='utf8')); d=torch.device('cuda')
P='openai/whisper-large-v3'; wp=WhisperProcessor.from_pretrained(P); w=WhisperForConditionalGeneration.from_pretrained(P,dtype=torch.float16).to(d)
Q='facebook/wav2vec2-lv-60-espeak-cv-ft'; fe=Wav2Vec2FeatureExtractor.from_pretrained(Q); pm=Wav2Vec2ForCTC.from_pretrained(Q).to(d).eval()
voc={v:k for k,v in json.load(open(hf_hub_download(Q,'vocab.json'),encoding='utf8')).items()}
def norm(s):
    s=re.sub('[\u064B-\u065F\u0670\u0640]','',s); s=re.sub('[أإآٱ]','ا',s).replace('ة','ه').replace('ى','ي').replace('ؤ','و').replace('ئ','ي')
    return re.sub('[^\u0621-\u064A]','',s)
def lev(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        c=[i]
        for j,y in enumerate(b,1): c.append(min(p[j]+1,c[-1]+1,p[j-1]+(x!=y)))
        p=c
    return p[-1]
res=[]
for i in range(0,len(items),4):
    b=items[i:i+4]; au=[]
    for it in b:
        x,sr=sf.read(it['wav'],dtype='float32'); x=x if x.ndim==1 else x.mean(1); it['empty']=len(x)<2400; x=np.zeros(8000,'float32') if it['empty'] else x; au.append(librosa.resample(x,orig_sr=sr,target_sr=16000))
    f=wp(au,sampling_rate=16000,return_tensors='pt').input_features.to(d,torch.float16)
    with torch.no_grad(): ids=w.generate(f,language='ar',task='transcribe',max_new_tokens=200)
    tx=wp.batch_decode(ids,skip_special_tokens=True)
    for it,x,t in zip(b,au,tx):
        with torch.no_grad(): lg=pm(fe(x,sampling_rate=16000,return_tensors='pt').input_values.to(d)).logits[0].argmax(-1).tolist()
        ph=[];pr=None
        for q in lg:
            if q!=pr and not voc[q].startswith('<'): ph.append(voc[q])
            pr=q
        a,h=norm(it['text']),norm(t); sil=librosa.effects.trim(x,top_db=35)[1]
        res.append(dict(id=it['id'],cer=9 if it['empty'] else round(lev(a,h)/max(1,len(a)),3),heard=t.strip(),ipa=''.join(ph),dur=round(len(x)/16000,2),voiced=round((sil[1]-sil[0])/16000,2),clip=round(float(np.abs(x).max()),2)))
json.dump(res,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,indent=0)
