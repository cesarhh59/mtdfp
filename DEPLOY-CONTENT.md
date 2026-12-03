# Desplegar contenido en DA (da.live) por línea de comandos

Cómo subir, previsualizar y publicar contenido de AEM Edge Delivery Services con DA como fuente, sin usar el editor web. Probado en `cesarhh59/mtdfp`.

## 0. Variables

```bash
OWNER=cesarhh59          # dueño del repo de GitHub (sitio *.aem.page)
REPO=mtdfp               # nombre del repo/sitio
REF=main                 # rama que se previsualiza/publica
DA_ORG=cesarhh59         # org en DA (normalmente = OWNER)
DA_SITE=mtdfp            # sitio en DA (normalmente = REPO)
```

### Comprobar la fuente de contenido real

No te fíes del remoto de git: un fork tiene otro dueño. La fuente real aparece en `sourceLocation`. Esta llamada necesita token, así que haz antes el paso 1 para que se genere `.hlx/.da-token.json`:

```bash
TOKEN=$(python3 -c "import json;print(json.load(open('.hlx/.da-token.json'))['access_token'])")
curl -s -H "Authorization: Bearer $TOKEN" \
  "https://admin.hlx.page/status/$OWNER/$REPO/$REF/index" | grep sourceLocation
# "sourceLocation": "markup:https://content.da.live/cesarhh59/mtdfp/"
```

## 1. Clonar el contenido de DA

```bash
npx -y @adobe/aem-cli content clone --path / --org $DA_ORG --site $DA_SITE
```

- Abre el navegador para iniciar sesión con Adobe IMS. El token queda en `.hlx/.da-token.json`; añade `.hlx/` a `.gitignore`.
- Crea `content/` con su propio git interno y un `.da-config.json`. Añade `content` a `.gitignore`.
- Si ya existe `content/` de otra org, muévelo o usa `--force`.

## 2. Preparar los documentos

DA guarda documentos completos. Si partes de ficheros `.plain.html`, como los de `drafts/`, envuélvelos así:

```bash
for f in index nav footer; do
  { printf '<body>\n  <header></header>\n  <main>\n'
    cat drafts/$f.plain.html
    printf '  </main>\n  <footer></footer>\n</body>\n'; } > content/$f.html
done
```

Formato del contenido:

- **Secciones:** un `<div>` por sección dentro de `<main>`.
- **Bloques:** `<div class="nombre variante">` con filas y celdas como `<div>` anidados.
- **Metadatos de sección:** `<div class="section-metadata">` con filas clave/valor. El servidor los convierte en `class` (para `Style`) y en atributos `data-*` (para el resto de claves).
- **Metadatos de página:** `<div class="metadata">` con `Title`, `Description`, etc.

Limitaciones de DA y del pipeline que hay que respetar:

| Problema | Solución |
|---|---|
| DA elimina los enlaces que solo contienen un `<span class="icon">` | Pon texto en el enlace y usa la notación de icono: `<a href="…">:facebook: Facebook</a>` |
| Los SVG de más de 40 KB fallan en la previsualización (`409`, `SVG is larger than 40KB`) | Conviértelos a PNG y súbelos a DA (paso 4) |
| Las imágenes externas (`https://otro-dominio/...`) | Se ingieren bien al previsualizar, siempre que sean públicas |

## 3. Subir los documentos HTML

```bash
npx -y @adobe/aem-cli content status
npx -y @adobe/aem-cli content add index.html nav.html footer.html   # rutas relativas a content/
npx -y @adobe/aem-cli content commit -m "Mensaje"
npx -y @adobe/aem-cli content push --dry-run
npx -y @adobe/aem-cli content push
```

Si `push` avisa de conflictos (remote modified), compara antes de forzar. DA normaliza el HTML al guardar, así que a veces el "conflicto" es tu propia subida anterior:

```bash
curl -s -H "Authorization: Bearer $TOKEN" \
  "https://admin.da.live/source/$DA_ORG/$DA_SITE/nav.html" > /tmp/remote-nav.html
# compara con content/nav.html y, solo si es seguro:
npx -y @adobe/aem-cli content push --force
```

## 4. Subir imágenes y otros binarios

`aem content push` dice que sube los PNG/JPG, pero no lo hace (la carpeta queda vacía). Súbelos con la API de DA:

```bash
for f in content/media/*.png; do
  curl -s -o /dev/null -w "$(basename $f): %{http_code}\n" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "data=@$f;type=image/png" \
    "https://admin.da.live/source/$DA_ORG/$DA_SITE/media/$(basename $f)"
done

# comprobar
curl -s -H "Authorization: Bearer $TOKEN" "https://admin.da.live/list/$DA_ORG/$DA_SITE/media"
```

En el HTML, refiérete a ellas con la URL de DA:

```html
<img src="https://content.da.live/cesarhh59/mtdfp/media/logo.png" alt="…">
```

Los PDF se suben igual (`type=application/pdf`) y se enlazan con su ruta del sitio, por ejemplo `/ministerio/organigrama-mtdfp.pdf`. Después hay que previsualizar el PDF como si fuera una página (paso 5).

## 5. Previsualizar (aem.page)

```bash
for p in nav footer index; do
  curl -s -D /tmp/h -o /dev/null -w "preview $p: %{http_code} " -X POST \
    -H "Authorization: Bearer $TOKEN" \
    "https://admin.hlx.page/preview/$OWNER/$REPO/$REF/$p"
  grep -i '^x-error:' /tmp/h || echo
done
```

- `200` significa que todo ha ido bien.
- Con `409` o `404`, la cabecera `x-error` explica la causa (SVG demasiado grande, documento inexistente, etc.).
- Después de subir imágenes nuevas, vuelve a previsualizar las páginas que las usan.

Comprobación del resultado:

```bash
curl -s "https://$REF--$REPO--$OWNER.aem.page/index.plain.html" | grep -o '^<div[^>]*>' | head
curl -s "https://$REF--$REPO--$OWNER.aem.page/nav.plain.html" | grep -o '<img[^>]*>'   # sin src="about:error"
```

## 6. Publicar (aem.live)

Publica **solo cuando el código que necesita ese contenido ya esté en `main`**. Si no, el sitio público se verá sin estilos.

```bash
for p in nav footer index; do
  curl -s -o /dev/null -w "live $p: %{http_code}\n" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    "https://admin.hlx.page/live/$OWNER/$REPO/$REF/$p"
done
```

## 7. Probar en local con el contenido real

```bash
npx -y @adobe/aem-cli up --no-open --url https://$REF--$REPO--$OWNER.aem.page
```

- Si existe `content/`, la CLI sirve esos ficheros antes que el contenido remoto. Muévelo temporalmente si quieres ver exactamente lo que hay previsualizado.
- Para trabajar con borradores locales sin DA: `aem up --html-folder drafts --html-mount /`. Añade `drafts/*` a `.hlxignore`.

## Seguridad

- No subas `.hlx/.da-token.json` ni imprimas el token. Cárgalo en una variable y haz `unset TOKEN` al terminar.
- El token de IMS caduca (campo `expires_at`). Si recibes `401`, repite cualquier comando `aem content` para renovarlo.
