export const config = {
  target: 0.7, minimum: 1, delay: 1, hours: 720, days: 30,
  discount: 0.4, storage: 2, transfer: 5, saas: 150,
  serverCapital: 240000, amortization: 36, upkeep: 3000,
  sizes: [
    {name:'Small', rate:4, capacity:100, cpu:2, ram:4},
    {name:'Medium', rate:8, capacity:200, cpu:4, ram:8},
    {name:'Large', rate:16, capacity:400, cpu:8, ram:16}
  ],
  paas: {rate:6, capacity:150}, serverCapacity:400
};
export const templates = {
  'College ERP':[20,12,8,6,8,15,35,65,110,135,150,140,105,115,145,135,110,85,55,42,35,28,24,20],
  'Food delivery':[18,12,8,6,8,15,32,55,68,58,65,105,155,130,85,65,75,115,165,190,150,95,55,30],
  'SaaS startup':[20,18,15,12,12,15,25,40,65,85,100,110,100,105,115,120,110,90,70,55,45,35,28,23]
};
export const defaults = {name:'College ERP', users:500, traffic:templates['College ERP'], storage:250, transfer:100, osControl:false, campus:false, community:false, productReady:true};
