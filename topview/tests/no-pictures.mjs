// Models with pictures in them load here without a browser: what the tests read is shape and motion.
globalThis.self??=globalThis;
globalThis.createImageBitmap??=async()=>({data:new Uint8Array(4),width:1,height:1,close(){}});
