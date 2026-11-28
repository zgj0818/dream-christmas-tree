const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'generated'));
http.createServer((req,res)=>{
 if(req.method==='POST'&&req.url==='/qa-export'){
 let chunks=[],size=0;req.on('data',chunk=>{size+=chunk.length;if(size>1000000){req.destroy();return;}chunks.push(chunk);});req.on('end',()=>{const data=Buffer.concat(chunks);fs.writeFileSync(path.join(root,'actual-packed.html'),data);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({bytes:data.length,url:'/actual-packed.html'}));});return;}
 const name=decodeURIComponent(req.url.split('?')[0]);const f=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!f.startsWith(root+'/')){res.writeHead(403);res.end();return;}
 fs.readFile(f,(err,data)=>{res.writeHead(err?404:200,{'Content-Type':f.endsWith('.png')?'image/png':'text/html; charset=utf-8'});res.end(err?'Not found':data);});
}).listen(Number(process.env.TREE_TEST_PORT||4173),'127.0.0.1');
