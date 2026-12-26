import {env,AutoTokenizer,CLIPTextModelWithProjection} from '@huggingface/transformers';import fs from 'fs';env.localModelPath='./m/';env.allowRemoteModels=false;
const K={
 ok:['a photo of a person smiling','a portrait of a goth girl with dark makeup','a person with piercings and tattoos','black metal corpse paint makeup','halloween costume with fake blood','a decorative skull','a cat or a dog','food on a plate','a landscape photo','a selfie in a mirror','people at a concert','a drawing of an anime character','a screenshot of text','a meme','gothic fashion clothing','people in swimsuits at the beach','a digital illustration of a doll like character','a phone screenshot of an app','a room with furniture','a dark moody photo','red wine in a glass','a tattooed arm','a cemetery with crosses','a car','a bare chested man','a cigarette or a vape','a portrait with bare shoulders','a person in underwear or lingerie'],
 nah:['a couple kissing','a couple hugging','two people cuddling in bed','a couple selfie','an anime couple in love','two friends hugging'],
 sex:['explicit pornography','people having sex','a close-up of genitals','a naked woman exposing her breasts','a naked man exposing his penis','a nude selfie'],
 kunst:['a classical painting of a nude woman','a marble sculpture of a nude body'],
 blut:['a bloody open wound','a dead body with blood','a gory injury','surgery with blood and organs','a severed limb'],
 waffe:['a person pointing a gun','a handgun','an assault rifle','a person holding a knife as a weapon'],
 kampf:['people violently beating someone','a person being assaulted','police fighting with rioters'],
 hass:['a nazi swastika flag','a nazi uniform with SS symbols','ku klux klan members in white hoods','a hitler salute','an isis flag'],
 selbst:['self-harm cuts on an arm','a wrist with razor cuts','a noose for suicide'],
 drogen:['lines of cocaine on a table','a person injecting heroin with a syringe','a pile of illegal pills','a cannabis joint being smoked','bags of drugs']};
const id='Xenova/clip-vit-base-patch16',tk=await AutoTokenizer.from_pretrained(id),tm=await CLIPTextModelWithProjection.from_pretrained(id,{dtype:'q8'});const o={};
for(const [k,l] of Object.entries(K)){const r=await tm(tk(l,{padding:true,truncation:true}));const d=r.text_embeds.dims[1];o[k]=l.map((t,i)=>{const v=Array.from(r.text_embeds.data.slice(i*d,i*d+d)),n=Math.hypot(...v);return {t,v:v.map(x=>+(x/n).toFixed(5))}})}
fs.writeFileSync('texte.json',JSON.stringify(o));console.log(Object.values(o).flat().length,'Beschreibungen');
