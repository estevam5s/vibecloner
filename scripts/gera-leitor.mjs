// O leitor roda dentro da página visitada. Vira texto para o empacotador não mexer nele.
import fs from "node:fs"; const s = fs.readFileSync("src/motor/leitor.fonte.js", "utf8"); new Function(s);
fs.writeFileSync("src/motor/leitor.ts", "// Gerado por scripts/gera-leitor.mjs a partir de leitor.fonte.js. Não edite aqui.\nexport const LEITOR = " + JSON.stringify(s) + ";\n");
