const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const parser = require("../src/main/resources/static/parser-validation.js");

test("accepts class-specific attributes and rejects unsupported attributes", () => {
    assert.equal(parser.attributeError("Rechteck", "breite"), null);
    assert.equal(parser.attributeError("Kreis", "xM"), null);
    assert.match(parser.attributeError("Kreis", "y"), /existiert nicht für Klasse 'Kreis'/);
    assert.match(parser.attributeError("Linie", "radius"), /existiert nicht für Klasse 'Linie'/);
    assert.match(parser.attributeError("Gruppe", "x"), /existiert nicht für Klasse 'Gruppe'/);
});

test("checks method parameter counts, including optional and zero-parameter methods", () => {
    assert.equal(parser.checkMethodParameters("wandern", "10, 0"), null);
    assert.equal(parser.checkMethodParameters("WandernBeenden", ""), null);
    assert.equal(parser.checkMethodParameters("fallen", ""), null);
    assert.equal(parser.checkMethodParameters("fallen", "500"), null);
    assert.match(parser.checkMethodParameters("wandern", "10"), /benötigt 2 Parameter/);
    assert.match(parser.checkMethodParameters("WandernBeenden", "1"), /benötigt 0 Parameter/);
    assert.match(parser.checkMethodParameters("drehen", "45,"), /fehlt/);
});

test("accepts valid constructors and rejects unknown types or wrong argument counts", () => {
    assert.deepEqual(parser.parseConstructor("k = new Kreis();"), {
        name: "k", type: "Kreis", params: ""
    });
    assert.deepEqual(parser.parseConstructor("g = new Gruppe(k, r);"), {
        name: "g", type: "Gruppe", params: "k, r"
    });
    assert.match(parser.parseConstructor("k = new Kreis(450,110);").error, /erwartet keine Parameter/);
    assert.match(parser.parseConstructor("x = new Unbekannt();").error, /existiert nicht/);
    assert.match(parser.parseConstructor("k = new Kreis(); extra").error, /Ungültiger Konstruktoraufruf/);
    assert.equal(parser.parseConstructor("warte(700);"), null);
});

test("counts commas inside quoted arguments as text", () => {
    assert.equal(parser.parameterCount('"eins,zwei"'), 1);
    assert.equal(parser.checkMethodParameters("einbinden", '"eins,zwei"'), null);
});

test("transferring an attribute updates duplicate and collapsed editor assignments", () => {
    const canvasSource = fs.readFileSync("src/main/resources/static/canvas.js", "utf8");
    const helperSource = canvasSource.match(/function replaceObjectCardAssignmentLines\([\s\S]*?\n\}/)?.[0];
    assert.ok(helperSource, "object-card assignment helper is present");
    const replaceAssignments = vm.runInNewContext(`${helperSource}; replaceObjectCardAssignmentLines`);

    const lines = [
        { text: "k.xM = 120;", hidden: false },
        { text: "// eingeklappter Block", hidden: false },
        { text: "k.xM = 180;", hidden: true }
    ];
    const replaced = replaceAssignments(lines, [/^\s*k\.xM\s*=/], "k.xM = 450;");

    assert.equal(replaced, true);
    assert.deepEqual(lines.map(line => line.text), [
        "k.xM = 450;",
        "// eingeklappter Block",
        "k.xM = 450;"
    ]);
});
