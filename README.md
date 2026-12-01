# Speicher-Schnellcheck

Web Component für den „Eigener API & SDK Block“ in epilot Journeys. Stadtwerke binden
sie auf ihrer Website ein, damit Gewerbekunden in einem Schritt sehen, welcher
Batteriespeicher zu ihrem Verbrauch passt und was er typischerweise bringt. Der nächste
Schritt der Journey ist der Lastgang für eine genaue Potenzialanalyse.

| Feld im Block | Wert |
|---|---|
| Tag-Name | `einklang-speicher-check` |
| Bündel-URL | `https://einklang-new-energy.github.io/speicher-schnellcheck/speicher-schnellcheck.js` |

Args (optional, „Option hinzufügen“):

| Schlüssel | Wert |
|---|---|
| `akzentfarbe` | Farbe des Stadtwerks, z. B. `#e2001a` |
| `flex` | `nein` blendet die Flexerlöse aus |

Die Speichergröße ist in Schritten zu 250 kWh wählbar, vorgeschlagen wird die Empfehlung
aus dem Verbrauch (aufgerundet auf 250 kWh). Die Ersparnis wächst nur bis zur passenden
Größe, darüber steigen nur die Flexerlöse.

Der Block meldet per `setValue`: `verbrauch_mwh`, `speicher_kwh`, `speicher_kw`,
`speicher_empfohlen_kwh`, `ersparnis_min_eur`, `ersparnis_max_eur`, `flex_eur`. Beim Rücksprung in den Schritt
übernimmt er Verbrauch und Speichergröße aus `value`.

`index.html` ist eine Testseite. Die Kennwerte stehen oben in
`speicher-schnellcheck.js`, ihre Herleitung liegt bei einklang intern.
