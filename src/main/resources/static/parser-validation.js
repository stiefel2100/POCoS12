/* Shared syntax metadata and validation used by the editor and interpreter. */
(function (root, factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    if (root) root.PocosParserValidation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    const attributes = Object.freeze({
        Rechteck: ["x", "y", "breite", "hoehe", "farbe", "visible", "z", "ebene", "winkel", "pivotX", "pivotY"],
        Kreis: ["xM", "yM", "radius", "farbe", "visible", "z", "ebene", "winkel", "pivotX", "pivotY"],
        Ellipse: ["x", "y", "breite", "hoehe", "farbe", "visible", "z", "ebene", "winkel", "pivotX", "pivotY"],
        Dreieck: ["x", "y", "breite", "hoehe", "versatz", "farbe", "visible", "z", "ebene", "winkel", "pivotX", "pivotY"],
        Linie: ["xA", "yA", "xE", "yE", "winkel", "farbe", "dicke", "visible", "z", "ebene", "pivotX", "pivotY"],
        Gruppe: ["vx", "vy_move", "gravity", "ebene"]
    });
    const methodParameters = Object.freeze({
        drehen: [1], DrehpunktSetzen: [2], wandern: [2], WandernBeenden: [0],
        rotieren: [1], RotationBeenden: [0], fallen: [0, 1], FallBeenden: [0],
        huepfen: [1], huepfenBeenden: [0], nachVorne: [0], inDenVordergrund: [0],
        nachHinten: [0], inDenHintergrund: [0], ausblenden: [0], einblenden: [0],
        ebene: [1], einbinden: [1], entfernen: [1], verschieben: [2],
        warte: [1], setzeZeichenflaeche: [1, 2]
    });

    function splitParameters(source) {
        const text = String(source ?? "").trim();
        if (!text) return [];
        let quote = null;
        let start = 0;
        const values = [];
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (quote) {
                if (ch === "\\") i++;
                else if (ch === quote) quote = null;
            } else if (ch === "'" || ch === '"') quote = ch;
            else if (ch === ",") {
                values.push(text.slice(start, i).trim());
                start = i + 1;
            }
        }
        if (quote) return { error: "Anführungszeichen nicht geschlossen" };
        values.push(text.slice(start).trim());
        if (values.some(part => !part)) return { error: "Übergabeparameter fehlt" };
        return values;
    }

    function parameterCount(source) {
        const values = splitParameters(source);
        return Array.isArray(values) ? values.length : values;
    }

    function checkMethodParameters(method, source) {
        const allowed = methodParameters[method];
        if (!allowed) return `Methode '${method}' existiert nicht`;
        const count = parameterCount(source);
        if (typeof count !== "number") return count.error;
        if (allowed.includes(count)) return null;
        const expected = allowed.length === 1
            ? String(allowed[0])
            : `${allowed.slice(0, -1).join(" oder ")} oder ${allowed.at(-1)}`;
        return `Methode '${method}' benötigt ${expected} Parameter`;
    }

    function parseConstructor(line) {
        const text = String(line).trim();
        const looksLikeConstructor = /^[A-Za-z_]\w*\s*=\s*new\b/.test(text);
        if (!looksLikeConstructor) return null;
        const match = text.match(/^([A-Za-z_]\w*)\s*=\s*new\s+([A-Za-z_]\w*)\s*\((.*)\)\s*;$/);
        if (!match) return { error: "Ungültiger Konstruktoraufruf. Erwartet wird name = new Klasse(...);" };
        const [, name, type, params] = match;
        if (!Object.hasOwn(attributes, type)) return { error: `Konstruktor '${type}' existiert nicht` };
        const count = parameterCount(params);
        if (typeof count !== "number") return { error: `Konstruktor '${type}': ${count.error}` };
        if (type !== "Gruppe" && count !== 0) return { error: `Konstruktor '${type}' erwartet keine Parameter` };
        return { name, type, params };
    }

    function attributeError(type, attribute) {
        if (!Object.hasOwn(attributes, type)) return `Objektklasse '${type}' existiert nicht`;
        if (!attributes[type].includes(attribute)) return `Attribut '${attribute}' existiert nicht für Klasse '${type}'`;
        return null;
    }

    return { attributes, methodParameters, splitParameters, parameterCount, checkMethodParameters, parseConstructor, attributeError };
});
