export function parse(bytes){let b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),dv=new DataView(b.buffer,b.byteOffset,b.byteLength),t=[];if(b.length>=84&&84+dv.getUint32(80,true)*50===b.length){for(let i=0;i<dv.getUint32(80,true);i++){let p=84+i*50+12;t.push(Array.from({length:3},(_,j)=>Array.from({length:3},(_,k)=>dv.getFloat32(p+12*j+4*k,true))))}}else{let s=new TextDecoder().decode(b),m=[...s.matchAll(/\bvertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];if(m.length%3)throw Error('Invalid ASCII STL');for(let i=0;i<m.length;i+=3)t.push(m.slice(i,i+3).map(v=>v.slice(1).map(Number)))}if(!t.length||t.some(a=>a.some(v=>v.some(x=>!Number.isFinite(x)))))throw Error('Empty or invalid STL');return t}
export function bounds(t){let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let a of t)for(let v of a)for(let i=0;i<3;i++){min[i]=Math.min(min[i],v[i]);max[i]=Math.max(max[i],v[i])}return {min,max}}
export function validate(t){let edges=new Map(),parent=t.map((_,i)=>i);function root(x){while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x}let key=v=>v.map(x=>Math.round(x*1e5)).join(',');for(let i=0;i<t.length;i++){let a=t[i].map(key);if(new Set(a).size!==3)throw Error('Degenerate STL triangle');for(let j=0;j<3;j++){let k=a[j],l=a[(j+1)%3],id=k<l?k+'|'+l:l+'|'+k,sign=k<l?1:-1,e=edges.get(id);if(e){e.n++;e.sign+=sign;parent[root(i)]=root(e.i)}else edges.set(id,{n:1,sign,i})}}let bad=0;for(let e of edges.values())if(e.n!==2||e.sign!==0)bad++;if(bad)throw Error('Mesh not closed/oriented: '+bad+' invalid edges');return new Set(t.map((_,i)=>root(i))).size}
export function binary(t){let b=new ArrayBuffer(84+t.length*50),d=new DataView(b);d.setUint32(80,t.length,true);for(let i=0;i<t.length;i++){let [a,c,e]=t[i],u=c.map((x,j)=>x-a[j]),v=e.map((x,j)=>x-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;[...n.map(x=>x/len),...a,...c,...e].forEach((x,j)=>d.setFloat32(84+i*50+j*4,x,true))}return b}

// Convert a sampled RGBA artwork mask into compact, slightly overlapping rectangles.
// Overlap prevents zero-width diagonal contacts from becoming non-manifold solids.
export function maskGeometry(pix,w,h,size){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||pix.length!==w*h*4||!Number.isFinite(size)||size<=0)throw Error('Invalid artwork mask');
 let alpha=false;for(let i=3;i<pix.length;i+=4)if(pix[i]<128){alpha=true;break}
 const on=(x,y)=>{let i=4*(y*w+x);return alpha?pix[i+3]>=128:pix[i+3]>=128&&(.299*pix[i]+.587*pix[i+1]+.114*pix[i+2])<180};
 let active=new Map(),rects=[],lo=[w,h],hi=[0,0];
 for(let y=0;y<h;y++){let next=new Map();for(let x=0;x<w;){if(!on(x,y)){x++;continue}let a=x;while(x<w&&on(x,y))x++;let key=a+':'+x,r=active.get(key);if(r){r[3]++;active.delete(key)}else r=[a,y,x-a,1];next.set(key,r);lo=[Math.min(lo[0],a),Math.min(lo[1],y)];hi=[Math.max(hi[0],x),Math.max(hi[1],y+1)]}rects.push(...active.values());active=next}rects.push(...active.values());
 if(!rects.length)throw Error('No visible artwork pixels');if(rects.length>12000)throw Error('Artwork too detailed; simplify the image');
 const k=size/Math.max(hi[0]-lo[0],hi[1]-lo[1]),e=.025;
 return `scale(${k}) translate(${JSON.stringify([-(lo[0]+hi[0])/2,(lo[1]+hi[1])/2])}) union(){${rects.map(([x,y,n,m])=>`translate([${x-e},${-y-m-e}]) square([${n+2*e},${m+2*e}]);`).join('')}}`;
}

// Shared raster coordinate frame for every solid SVG color. Pixel centers are
// assigned to the closest source color; no independent recentering or scaling.
export function colorGeometry(pix,w,h,size,palette){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||pix.length!==w*h*4||!Number.isFinite(size)||size<=0||!Array.isArray(palette)||!palette.length||palette.length>8||palette.some(c=>!/^#[0-9a-f]{6}$/i.test(c.source)))throw Error('Invalid solid-color artwork');
 const rgb=palette.map(c=>[1,3,5].map(i=>parseInt(c.source.slice(i,i+2),16))), labels=new Int16Array(w*h).fill(-1),lo=[w,h],hi=[0,0];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,j=i*4;if(pix[j+3]<128)continue;let best=Infinity,idx=0;for(let k=0;k<rgb.length;k++){let d=rgb[k].reduce((v,c,a)=>v+(c-pix[j+a])**2,0);if(d<best){best=d;idx=k}}labels[i]=idx;lo[0]=Math.min(lo[0],x);lo[1]=Math.min(lo[1],y);hi[0]=Math.max(hi[0],x+1);hi[1]=Math.max(hi[1],y+1)}
 const k=size/Math.max(hi[0]-lo[0],hi[1]-lo[1]);if(!Number.isFinite(k)||k<=0)throw Error('Empty color artwork');
 let out=[];for(let idx=0;idx<rgb.length;idx++){let active=new Map(),rects=[];for(let y=0;y<h;y++){let next=new Map();for(let x=0;x<w;){if(labels[y*w+x]!==idx){x++;continue}let a=x;while(x<w&&labels[y*w+x]===idx)x++;let key=a+':'+x,r=active.get(key);if(r){r[3]++;active.delete(key)}else r=[a,y,x-a,1];next.set(key,r)}rects.push(...active.values());active=next}rects.push(...active.values());if(rects.length>6000)throw Error('Color artwork too detailed');if(!rects.length)continue;
 const e=.025;out.push({index:idx,code:`scale(${k}) translate(${JSON.stringify([-(lo[0]+hi[0])/2,(lo[1]+hi[1])/2])}) union(){${rects.map(([x,y,n,m])=>`translate([${x-e},${-y-m-e}]) square([${n+2*e},${m+2*e}]);`).join('')}}`});}return out;
}
