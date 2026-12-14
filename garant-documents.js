// The agent and the office use the same print template and PDF renderer.
const LOGO_DATA=location.origin+'/assets/garant-logo-exact.svg?v=6';
const DOCUMENT_LOGO='<img class="invoice-brand-logo" src="'+LOGO_DATA+'" width="390" height="200" alt="GARANT">';
const NICOTINE_TAX_NOTE='Impuesto especial sobre bolsas de nicotina: tipo aplicable 0,10 €/g. Impuesto satisfecho conforme a los artículos 64 sexies y 64 septies de la Ley 38/1992, de Impuestos Especiales.';
const AGENT_ID='eaf58f27-10e3-4f84-8dab-13e77edd5ce0';
const isAgentAlbaran=p=>p?.id===AGENT_ID&&p.role==='agent'&&p.active===true&&String(p.status||'active')==='active';
const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'EUR'}).format(Number(n||0));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const formatDateDMY=s=>{if(!s)return '—';const p=String(s).slice(0,10).split('-');return p.length===3?p[2]+'-'+p[1]+'-'+p[0]:String(s)};
const countryName=code=>({ES:'España',EE:'Estonia',LT:'Lituania',LV:'Letonia',PT:'Portugal',DE:'Alemania',FR:'Francia',IT:'Italia',GB:'Reino Unido',NO:'Noruega'})[(code||'').toUpperCase()]||code||'';
const fullClientAddress=cl=>[cl.address,[cl.postal_code,cl.city].filter(Boolean).join(' '),countryName(cl.country_code)].filter(Boolean).join(', ');
function documentHeader(title,date,number,numberLabel){
 return '<div class="document-header"><div class="document-company">'+DOCUMENT_LOGO+
 '<b>PG Nord Garant S.L.</b><br>C/Mare Nostrum 42, Bahia de la Plata<br>Estepona (Malaga), 29680<br>NIF B26984146</div>'+
 '<div class="document-heading"><div class="invoice-title">'+title+'</div>'+
 '<div class="invoice-box"><div><span>Fecha</span><b>'+esc(date)+'</b></div><div><span>'+numberLabel+'</span><b>'+esc(number||'')+'</b></div></div></div></div>';
}


function albaranModal(x,items,cl,inv,agentCopy=false){
   // Correcting a delivery note must not change the customer's master record.
   const address=((agentCopy||x.created_by===AGENT_ID)&&x.delivery_address?.trim())||fullClientAddress(cl);
   const m=document.createElement('div');m.className='inv-modal';
   m.innerHTML='<div class="inv-panel"><div class="top"><div><h2 style="margin:0">ALBARÁN</h2><div class="muted">'+esc(x.number)+'</div></div><div class="invoice-actions"><button id="albDownload" class="btn invoice-btn">Скачать PDF</button><button id="albPrint" class="btn">Печать</button><button id="albViewClose" class="btn">×</button></div></div>'+
   '<div id="albPaper" class="invoice-paper document-albaran">'+documentHeader('ALBARÁN DE ENTREGA',formatDateDMY(x.albaran_date),x.number,'Nº Albarán')+
   '<div class="document-client"><span class="invoice-client-label">Cliente</span><div style="margin-top:10px;line-height:1.55"><b>'+esc(cl.name||'')+'</b>'+
   (address?'<br><b>Dirección:</b> '+esc(address):'<br><span class="muted">Dirección no completada en la ficha del cliente</span>')+
   (cl.tax_id?'<br><b>NIF/CIF:</b> '+esc(cl.tax_id):'')+
   (cl.phone?'<br><b>Tel.:</b> '+esc(cl.phone):'')+
   (cl.email?'<br><b>Email:</b> '+esc(cl.email):'')+
   (inv?'<br><b>Factura relacionada:</b> '+esc(inv.number):'')+
   '</div></div>'+
   '<table class="invoice-table"><thead><tr><th>Mercancía</th><th>Cantidad</th><th>Precio unidad</th><th>Subtotal</th></tr></thead><tbody>'+items.map((i,n)=>'<tr><td>'+(n+1)+'- '+esc(i.description)+'</td><td class="amount">'+Number(i.quantity).toLocaleString('ru-RU')+'</td><td class="amount">'+Number(i.unit_price||0).toFixed(2).replace('.',',')+' €</td><td class="amount">'+Number(i.line_subtotal||0).toFixed(2).replace('.',',')+' €</td></tr>').join('')+'<tr><td><b>TOTAL UNIDADES</b></td><td class="amount"><b>'+items.reduce((sum,i)=>sum+Number(i.quantity||0),0).toLocaleString('ru-RU')+'</b></td><td></td><td></td></tr></tbody></table>'+
   '<div style="display:flex;justify-content:flex-end"><table class="invoice-total-box"><tr><td>Subtotal</td><td>'+Number(x.subtotal||0).toFixed(2).replace('.',',')+' €</td></tr><tr><td>IVA '+Number(x.vat_rate||0).toFixed(1).replace('.',',')+'%</td><td>'+Number(x.vat_total||0).toFixed(2).replace('.',',')+' €</td></tr>'+(Number(x.recargo_rate||0)>0?'<tr><td>Recargo '+Number(x.recargo_rate).toFixed(1).replace('.',',')+'%</td><td>'+Number(x.recargo_total||0).toFixed(2).replace('.',',')+' €</td></tr>':'')+'<tr><td><b>TOTAL</b></td><td><b>'+Number(x.total||0).toFixed(2).replace('.',',')+' €</b></td></tr></table></div>'+
   (x.notes?'<div style="margin-top:14px"><b>Notas:</b> '+esc(x.notes)+'</div>':'')+
   '<div class="invoice-footer" style="display:block;margin-top:24px;padding-top:12px;border-top:1px solid #d1d5db;line-height:1.6;break-inside:avoid"><b>PG Nord Garant S.L.</b><br><span>Email: sales@pgnord.eu</span><br><span>Tel.: +34 667 007 009</span></div>'+
   '<div class="nicotine-tax-note">'+esc(NICOTINE_TAX_NOTE)+'</div>'+
   '</div></div>';
   return m;
}

async function getHighResLogoPng(){
 try{
   const response=await fetch(LOGO_DATA,{cache:'no-store'});
   if(!response.ok)throw new Error('logo HTTP '+response.status);
   const url=window.URL.createObjectURL(await response.blob());
   try{
     const img=new Image();
     await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
     const ratio=img.naturalHeight/img.naturalWidth;
     const canvas=document.createElement('canvas');
     canvas.width=1800;canvas.height=Math.max(1,Math.round(1800*ratio));
     const ctx=canvas.getContext('2d');
     if(!ctx)throw new Error('canvas');
     ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
     ctx.drawImage(img,0,0,canvas.width,canvas.height);
     const logo=canvas.toDataURL('image/png',1);
     canvas.width=canvas.height=0;
     return logo;
   }finally{window.URL.revokeObjectURL(url)}
 }catch(e){
   return LOGO_DATA;
 }
}

async function buildDocumentPdf(paper,number,prefix,mobile=false){
 let frame;
 try{
   // Render in a separate desktop-sized document so mobile styles, modal
   // scrolling and the position of the main page cannot shift the PDF.
   frame=document.createElement('iframe');
   frame.setAttribute('aria-hidden','true');
   frame.style.cssText='position:fixed;left:0;top:0;width:1024px;height:1000px;border:0;z-index:-100;pointer-events:none';
   document.body.appendChild(frame);
   const doc=frame.contentDocument;
   doc.open();
   doc.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=1024"></head><body></body></html>');
   doc.close();
   document.querySelectorAll('head style').forEach(style=>doc.head.appendChild(style.cloneNode(true)));
   const style=doc.createElement('style');
   style.textContent='html,body{margin:0!important;padding:0!important;background:#fff!important;width:1024px;overflow:visible!important}*{box-sizing:border-box}.pdf-paper{width:790px!important;max-width:790px!important;margin:0!important;padding:24px 26px 20px!important;background:#fff;color:#111;font:15px Arial,sans-serif;line-height:1.32}.pdf-paper .invoice-brand-logo{width:165px!important;max-width:165px!important;height:auto!important;margin-bottom:8px!important}.pdf-paper .invoice-head{display:grid;grid-template-columns:1.28fr .92fr;gap:34px;align-items:start}.pdf-paper .invoice-title{font-size:28px!important;margin:8px 0 14px!important;padding-bottom:5px!important}.pdf-paper .invoice-client-label,.pdf-paper .invoice-pay-label{font-size:15px!important;padding-bottom:4px!important}.pdf-paper .invoice-box div{padding:6px 8px!important;font-size:14px!important}.pdf-paper .invoice-table{table-layout:fixed;width:100%;margin-top:14px!important}.pdf-paper .invoice-table th,.pdf-paper .invoice-table td{padding:7px 6px!important;font-size:14px!important;line-height:1.25!important;overflow-wrap:anywhere}.pdf-paper .invoice-table th:nth-child(1){width:38%!important}.pdf-paper .invoice-table th:nth-child(2){width:12%!important}.pdf-paper .invoice-table th:nth-child(3){width:10%!important}.pdf-paper .invoice-table th:nth-child(4){width:19%!important}.pdf-paper .invoice-table th:nth-child(5){width:21%!important}.pdf-paper .invoice-total-box{width:330px!important}.pdf-paper .invoice-total-box td{padding:6px 8px!important;font-size:14px!important}.pdf-paper .invoice-footer{margin-top:12px!important;padding-bottom:10px!important;font-size:13.5px!important;line-height:1.35!important}.pdf-paper .invoice-sign{margin-top:16px!important}.pdf-paper tr,.pdf-paper .invoice-total-box,.pdf-paper .invoice-footer{break-inside:avoid;page-break-inside:avoid}';
   doc.head.appendChild(style);
   doc.head.appendChild(document.getElementById('document-style').cloneNode(true));
   const clone=paper.cloneNode(true);clone.removeAttribute('id');
   clone.classList.add('pdf-paper');
   const hiLogo=await getHighResLogoPng();
   clone.querySelectorAll('.invoice-brand-logo').forEach(img=>{img.src=hiLogo;img.removeAttribute('srcset')});
   doc.body.appendChild(clone);
   await Promise.all([
     'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
     'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js'
   ].map(src=>new Promise((resolve,reject)=>{
     const script=doc.createElement('script');script.src=src;
     const timeout=setTimeout(()=>reject(new Error('Истекло время загрузки PDF.')),15000);
     script.onload=()=>{clearTimeout(timeout);resolve()};
     script.onerror=()=>{clearTimeout(timeout);reject(new Error('Не удалось загрузить библиотеку PDF. Проверьте интернет и повторите.'))};
     doc.head.appendChild(script);
   })));
   await Promise.all(Array.from(clone.querySelectorAll('img')).map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=resolve;img.onerror=resolve})));
   if(doc.fonts?.ready)await doc.fonts.ready;
   frame.contentWindow.scrollTo(0,0);
   const filename=String(prefix||'Documento')+'_'+String(number||'documento').replace(/[^a-zA-Z0-9_-]/g,'_')+'.pdf';
   // Capture the whole document directly. html2pdf's intermediate wrapper
   // resized the page and could clip it in tablet browsers.
   const width=Math.ceil(Math.max(clone.scrollWidth,clone.getBoundingClientRect().width));
   const height=Math.ceil(Math.max(clone.scrollHeight,clone.getBoundingClientRect().height));
   // Keep the canvas below Safari's memory limits for long delivery notes.
   const scale=mobile?Math.min(2.4,Math.sqrt(8000000/(width*height)),12000/height):Math.min(3,Math.sqrt(18000000/(width*height)));
   const canvas=await frame.contentWindow.html2canvas(clone,{
     scale,useCORS:true,backgroundColor:'#ffffff',scrollX:0,scrollY:0,
     windowWidth:1024,windowHeight:Math.max(1000,height),width,height
   });
   if(!canvas.width||!canvas.height)throw new Error('Не удалось сформировать изображение документа');
   const pdf=new frame.contentWindow.jspdf.jsPDF({unit:'mm',format:'a4',orientation:'portrait'});
   const margin=8,printWidth=pdf.internal.pageSize.getWidth()-margin*2;
   const printHeight=pdf.internal.pageSize.getHeight()-margin*2;
   const pixelsPerMm=canvas.width/printWidth;
   const pagePixels=Math.floor(printHeight*pixelsPerMm);
   const rect=clone.getBoundingClientRect(),ratio=canvas.width/width;
   const rows=Array.from(clone.querySelectorAll('tr,.invoice-footer')).map(el=>{
     const r=el.getBoundingClientRect();
     return {top:Math.floor((r.top-rect.top)*ratio),bottom:Math.ceil((r.bottom-rect.top)*ratio)};
   });
   let offset=0,page=0;
   while(offset<canvas.height){
     let bottom=Math.min(offset+pagePixels,canvas.height);
     if(bottom<canvas.height){
       const crossing=rows.find(r=>r.top>offset&&r.top<bottom&&r.bottom>bottom);
       if(crossing)bottom=crossing.top;
     }
     const slice=doc.createElement('canvas');slice.width=canvas.width;slice.height=bottom-offset;
     const ctx=slice.getContext('2d');
     if(!ctx)throw new Error('Недостаточно памяти для PDF');
     ctx.drawImage(canvas,0,offset,canvas.width,slice.height,0,0,canvas.width,slice.height);
     if(page++)pdf.addPage();
     pdf.addImage(slice.toDataURL('image/jpeg',0.95),'JPEG',margin,margin,printWidth,slice.height/pixelsPerMm);
     slice.width=0;slice.height=0;offset=bottom;
   }
   const blob=pdf.output('blob');
   canvas.width=0;canvas.height=0;
   const file=new Blob([blob],{type:'application/pdf'});
   if(!file.size)throw new Error('Получен пустой PDF');
   return {file,filename};
 }finally{frame?.remove()}
}

export {LOGO_DATA,NICOTINE_TAX_NOTE,isAgentAlbaran,money,esc,formatDateDMY,documentHeader,albaranModal,buildDocumentPdf};
