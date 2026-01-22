let value:any;


value = 2;
value = "Hello World";
value = [11,2,3]
value.toUpperCase();

let newValue:unknown;

newValue = 2;
newValue= "Hello World"
newValue = [1,2,3];


if(typeof newValue === 'string') {
  newValue.toUpperCase();
}


type product = {
  name:string,
  price:number,
  discount?:number
}

const item1:Omit<product,"price"> = {
  name:"headphone",
  discount:35
}
const item2:Required<product,> = {
  name:"headphone",
  price:500,
  discount:35
}
const item3:Partial<product> = {
  name:"headphone"
}
const item4:Pick<product,"price"> = {
  price:500
}


