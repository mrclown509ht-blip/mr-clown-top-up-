const express=require("express");
const path=require("path");
const crypto=require("crypto");
const {Pool}=require("pg");
const app=express();
const port=process.env.PORT||3000;
const db=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL}):null;
const ADMIN_TOKEN=process.env.ADMIN_TOKEN||"mrclown-admin-change-me";

app.use(express.json());
app.use(express.static(path.join(__dirname,"../public")));

const products=[
{id:1,name:"100 + 10",diamonds:100,bonus:10,price:175},
{id:2,name:"200 + 20",diamonds:200,bonus:20,price:350},
{id:3,name:"310 + 31",diamonds:310,bonus:31,price:525},
{id:4,name:"410 + 41",diamonds:410,bonus:41,price:700},
{id:5,name:"520 + 52",diamonds:520,bonus:52,price:875},
{id:6,name:"620 + 62",diamonds:620,bonus:62,price:1050},
{id:7,name:"720 + 72",diamonds:720,bonus:72,price:1225},
{id:8,name:"830 + 83",diamonds:830,bonus:83,price:1400},
{id:9,name:"1060 + 106",diamonds:1060,bonus:106,price:1750},
{id:10,name:"2180 + 218",diamonds:2180,bonus:218,price:3500},
{id:11,name:"5600 + 560",diamonds:5600,bonus:560,price:7800}
];
const memoryOrders=[];

app.get("/api/products",(req,res)=>res.json(products));

app.post("/api/orders",async(req,res)=>{
  const {productId,freeFireId,playerName="",phone,payment}=req.body;
  const p=products.find(x=>x.id===Number(productId));
  if(!p||!String(freeFireId||"").trim()||!String(phone||"").trim()||!["MonCash","NatCash"].includes(payment))
    return res.status(400).json({error:"Informations de commande invalides"});
  const order={id:crypto.randomUUID(),orderNumber:"MCT-"+Date.now().toString().slice(-8),
    productId:p.id,product:p.name,amount:p.price,freeFireId:String(freeFireId).trim(),
    playerName:String(playerName||"").trim(),phone:String(phone).trim(),payment,
    status:"payment_pending",createdAt:new Date().toISOString()};
  memoryOrders.unshift(order);
  if(db){
    try{
      await db.query(`CREATE TABLE IF NOT EXISTS site_orders(
        id UUID PRIMARY KEY, order_number VARCHAR(30) UNIQUE NOT NULL,
        product_id INT NOT NULL, product_name VARCHAR(100) NOT NULL,
        amount_g INT NOT NULL, free_fire_id VARCHAR(80) NOT NULL,
        player_name VARCHAR(120), phone VARCHAR(40) NOT NULL,
        payment VARCHAR(20) NOT NULL, status VARCHAR(40) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
      await db.query(`INSERT INTO site_orders
        (id,order_number,product_id,product_name,amount_g,free_fire_id,player_name,phone,payment,status)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [order.id,order.orderNumber,p.id,p.name,p.price,order.freeFireId,order.playerName,order.phone,payment,order.status]);
    }catch(e){ console.error("PostgreSQL:",e.message); }
  }
  res.status(201).json(order);
});

function admin(req,res,next){
  if(req.headers.authorization!==`Bearer ${ADMIN_TOKEN}`) return res.status(401).json({error:"Accès admin refusé"});
  next();
}
app.post("/api/admin/login",(req,res)=>{
  if(req.body.token===ADMIN_TOKEN) res.json({ok:true,role:"super_admin"});
  else res.status(401).json({error:"Token incorrect"});
});
app.get("/api/admin/orders",admin,async(req,res)=>{
  if(db){
    try{
      const r=await db.query("SELECT * FROM site_orders ORDER BY created_at DESC");
      return res.json(r.rows);
    }catch(e){}
  }
  res.json(memoryOrders);
});
app.patch("/api/admin/orders/:number",admin,async(req,res)=>{
  const allowed=["payment_pending","payment_review","paid","processing","completed","cancelled"];
  if(!allowed.includes(req.body.status)) return res.status(400).json({error:"Statut invalide"});
  if(db){try{
    const r=await db.query("UPDATE site_orders SET status=$1 WHERE order_number=$2 RETURNING *",[req.body.status,req.params.number]);
    if(r.rowCount) return res.json(r.rows[0]);
  }catch(e){}}
  const o=memoryOrders.find(x=>x.orderNumber===req.params.number);
  if(!o)return res.status(404).json({error:"Commande introuvable"});
  o.status=req.body.status;res.json(o);
});
app.get("/api/health",async(req,res)=>{
  let database="memory";
  if(db){try{await db.query("SELECT 1");database="postgresql"}catch(e){database="offline"}}
  res.json({ok:true,database});
});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"../public/index.html")));
app.listen(port,()=>console.log(`Mr Clown Top Up sur http://localhost:${port}`));
