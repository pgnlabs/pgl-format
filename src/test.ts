import { WSID } from "./common/identifier";

let i = 0;

for(; i < 10; ++i) {
  console.log(WSID.new().toString());
}

console.log("\n\n");
i = 0;

setTimeout(() => {
  for(; i < 10; ++i) {
    console.log(WSID.new().toString());
  }

  console.log("\n\n");
  i = 0;
}, 1000 * 10);

setTimeout(() => {
  for(; i < 10; ++i) {
    console.log(WSID.new().toString());
  }

  console.log("\n\n");
  i = 0;
}, 1000 * 60);
