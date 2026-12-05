On Error Resume Next
Dim r, raiz, pi, fso, dEl, dPk, dCn, dKeep, SALIDA, LOGF
Set fso = CreateObject("Scripting.FileSystemObject")
Set dEl = CreateObject("Scripting.Dictionary")
Set dPk = CreateObject("Scripting.Dictionary")
Set dCn = CreateObject("Scripting.Dictionary")
Set dKeep = CreateObject("Scripting.Dictionary")
SALIDA = "C:\sig\out\"
LOGF = "C:\sig\log.txt"

Function Ascii(s)
  Dim i, c, o
  o = ""
  For i = 1 To Len(s)
    c = AscW(Mid(s, i, 1))
    If c > 31 And c < 127 Then o = o & Chr(c) Else o = o & "?"
  Next
  Ascii = o
End Function
Sub Log(s)
  On Error Resume Next
  Dim f
  Set f = fso.OpenTextFile(LOGF, 8, True)
  f.WriteLine Time & " " & Ascii(s)
  f.Close
End Sub
Sub Chk(ctx)
  If Err.Number <> 0 Then
    Log "ERROR " & ctx & " n=" & Err.Number & " " & Err.Description
    Err.Clear
  End If
End Sub

Function Pkg(ruta)
  On Error Resume Next
  Dim partes, padre, p, i, acum
  If dPk.Exists(ruta) Then
    Set Pkg = dPk(ruta)
    Exit Function
  End If
  partes = Split(ruta, "|")
  Set padre = raiz
  acum = ""
  For i = 0 To UBound(partes)
    If acum = "" Then acum = partes(i) Else acum = acum & "|" & partes(i)
    If dPk.Exists(acum) Then
      Set padre = dPk(acum)
    Else
      Set p = padre.Packages.AddNew(CStr(partes(i)), "")
      p.Update
      padre.Packages.Refresh
      dPk.Add acum, p
      Set padre = p
    End If
  Next
  Chk "Pkg " & ruta
  Set Pkg = padre
End Function

Function Elem(clave, ruta, tipo, nombre, est, padre, notas)
  On Error Resume Next
  Dim p, e, q
  If dEl.Exists(clave) Then
    Set Elem = dEl(clave)
    Exit Function
  End If
  Set p = Pkg(ruta)
  If tipo = "Package" Then
    Set q = p.Packages.AddNew(CStr(nombre), "")
    q.Update
    p.Packages.Refresh
    Set e = q.Element
    If est <> "" Then e.Stereotype = est
    If notas <> "" Then e.Notes = notas
    e.Update
  Else
    Set e = p.Elements.AddNew(CStr(nombre), CStr(tipo))
    If est <> "" Then e.Stereotype = est
    If padre <> "" Then e.ParentID = dEl(padre).ElementID
    If notas <> "" Then e.Notes = notas
    e.Update
    p.Elements.Refresh
  End If
  dEl.Add clave, e
  Chk "Elem " & clave
  Set Elem = e
End Function

Sub Attr(clave, nombre, tipo, est, pos)
  On Error Resume Next
  Dim a
  Set a = dEl(clave).Attributes.AddNew(nombre, tipo)
  If est <> "" Then a.Stereotype = est
  a.Visibility = "Public"
  a.Pos = pos
  a.Update
  Chk "Attr " & clave
End Sub

Function Dia(ruta, nombre, tipo)
  On Error Resume Next
  Dim p, d
  Set p = Pkg(ruta)
  Set d = p.Diagrams.AddNew(CStr(nombre), CStr(tipo))
  d.Update
  p.Diagrams.Refresh
  dKeep.RemoveAll
  Chk "Dia " & nombre
  Set Dia = d
End Function

Sub Obj(d, clave, l, t, w, h)
  On Error Resume Next
  Dim o
  Set o = d.DiagramObjects.AddNew("l=" & l & ";r=" & (l + w) & ";t=" & (-t) & ";b=" & (-(t + h)) & ";", "")
  o.ElementID = dEl(clave).ElementID
  o.Update
  Chk "Obj " & clave
End Sub

Sub Con(de, a, tipo, nombre, cd, ca)
  On Error Resume Next
  Dim k, c, origen
  k = de & ">" & a & ">" & tipo & ">" & nombre
  If dCn.Exists(k) Then
    dKeep(CStr(dCn(k))) = 1
    Exit Sub
  End If
  Set origen = dEl(de)
  Set c = origen.Connectors.AddNew(nombre, tipo)
  c.SupplierID = dEl(a).ElementID
  c.Update
  If cd <> "" Then
    c.ClientEnd.Cardinality = cd
    c.ClientEnd.Update
  End If
  If ca <> "" Then
    c.SupplierEnd.Cardinality = ca
    c.SupplierEnd.Update
  End If
  origen.Connectors.Refresh
  dCn.Add k, c.ConnectorID
  dKeep(CStr(c.ConnectorID)) = 1
  Chk "Con " & de & " " & a
End Sub

Sub Fin(d, idd)
  On Error Resume Next
  Dim i, dl
  d.DiagramObjects.Refresh
  d.DiagramLinks.Refresh
  For i = 0 To d.DiagramLinks.Count - 1
    Set dl = d.DiagramLinks.GetAt(i)
    If Not dKeep.Exists(CStr(dl.ConnectorID)) Then
      dl.IsHidden = True
      dl.Update
    End If
  Next
  r.ReloadDiagram d.DiagramID
  pi.PutDiagramImageToFile d.DiagramGUID, SALIDA & idd & ".png", 1
  Chk "export " & idd
  Log "ok " & idd
End Sub

' ---------------------------------------------------------------- datos
Dim CU(9), ACT(9), i, d, k, y, n, lista
CU(1) = "Buscar oficina por trámite"
CU(2) = "Consultar ficha de la oficina"
CU(3) = "Obtener ruta a pie (Cómo llegar)"
CU(4) = "Encontrar la oficina más cercana"
CU(5) = "Consultar elementos en un radio o edificio"
CU(6) = "Digitalizar elementos geográficos"
CU(7) = "Editar atributos de una oficina"
CU(8) = "Consultar tabla de infraestructura y exportar capas"
CU(9) = "Consultar a la guía que habla"
ACT(1) = "V": ACT(2) = "V": ACT(3) = "V": ACT(4) = "V": ACT(5) = "V"
ACT(6) = "A": ACT(7) = "A": ACT(8) = "A,D": ACT(9) = "V"

Set r = CreateObject("EA.Repository")
Chk "CreateObject"
r.OpenFile "C:\sig\sig.qea"
Chk "OpenFile"
Set raiz = r.Models.GetAt(0)
raiz.Name = "SIG Vicerrectorado (1) - Grupo 4"
raiz.Update
Set pi = r.GetProjectInterface()
Log "inicio"

Const RQ = "Requisitos|Casos de uso"
Elem "V", "Requisitos|Actores", "Actor", "Visitante", "", "", "Estudiante, docente o persona externa"
Elem "A", "Requisitos|Actores", "Actor", "Administrador SIG", "", "", "Integrante del equipo responsable de los datos"
Elem "D", "Requisitos|Actores", "Actor", "Docente", "", "", ""
For i = 1 To 9
  Elem "CU0" & i, RQ, "UseCase", CU(i), "", "", ""
Next

' Casos de uso individuales
For i = 1 To 9
  Set d = Dia(RQ, "CU0" & i & ": " & CU(i), "Use Case")
  lista = Split(ACT(i), ",")
  For k = 0 To UBound(lista)
    Obj d, lista(k), 40, 40 + k * 150, 70, 100
    Con lista(k), "CU0" & i, "UseCase", "", "", ""
  Next
  Obj d, "CU0" & i, 260, 55 + UBound(lista) * 75, 260, 70
  Fin d, "CU0" & i
Next

' Modelo general
Elem "SB", RQ, "Boundary", "Sistema SIG · Oficinas del Vicerrectorado (1)", "", "", ""
Set d = Dia(RQ, "Modelo general de casos de uso", "Use Case")
Obj d, "SB", 230, 20, 420, 740
Obj d, "V", 60, 260, 70, 100
Obj d, "A", 760, 180, 70, 100
Obj d, "D", 760, 450, 70, 100
For i = 1 To 9
  n = i: If i = 9 Then n = 6 Else If i >= 6 Then n = i + 1
  Obj d, "CU0" & i, 270, 60 + (n - 1) * 78, 340, 60
  lista = Split(ACT(i), ",")
  For k = 0 To UBound(lista)
    Con lista(k), "CU0" & i, "UseCase", "", "", ""
  Next
Next
Fin d, "general"

' ---------------------------------------------------------------- paquetes
Dim PK(4), NOTA(4), PCU(4), PACT(4)
PK(0) = "Consultas geográficas": NOTA(0) = "Búsqueda por trámite, oficina más cercana, radio y contenido de polígonos con PostGIS": PCU(0) = "1,4,5": PACT(0) = "V"
PK(1) = "Información de oficinas": NOTA(1) = "Fichas alfanuméricas, trámites, responsables, ruta a pie y guía que habla": PCU(1) = "2,3,9": PACT(1) = "V"
PK(2) = "Gestión de datos espaciales": NOTA(2) = "Digitalización de puntos y edición de atributos sobre la base espacial": PCU(2) = "6,7": PACT(2) = "A"
PK(3) = "Reportes y exportación": NOTA(3) = "Tabla de infraestructura y descarga en CSV, GeoJSON y Shapefile": PCU(3) = "8": PACT(3) = "A,D"
Const AN = "Análisis|Paquetes"
For i = 0 To 3
  Elem "P" & i, AN, "Package", PK(i), "", "", NOTA(i)
  Elem "N" & i, AN, "Note", "", "", "", NOTA(i)
Next
Set d = Dia(AN, "Identificación de paquetes", "Package")
For i = 0 To 3
  Obj d, "P" & i, 40, 30 + i * 150, 240, 110
  Obj d, "N" & i, 340, 50 + i * 150, 300, 70
  Con "N" & i, "P" & i, "NoteLink", "", "", ""
Next
Fin d, "paquetes"

Dim cus
For i = 0 To 3
  cus = Split(PCU(i), ",")
  ' Relación paquete - casos de uso
  Set d = Dia(AN, "Relación: " & PK(i), "Package")
  n = UBound(cus) + 1
  Obj d, "P" & i, 30, 30 + (n - 1) * 55, 190, 90
  For k = 0 To UBound(cus)
    Obj d, "CU0" & cus(k), 330, 30 + k * 110, 230, 80
    Con "P" & i, "CU0" & cus(k), "Dependency", "", "", ""
  Next
  Fin d, "rel" & i
  ' Vista del paquete
  Set d = Dia(AN, "Vista: " & PK(i), "Use Case")
  lista = Split(PACT(i), ",")
  y = n
  If UBound(lista) + 1 > y Then y = UBound(lista) + 1
  Obj d, "P" & i, 20, 20, 560, 80 + y * 130
  For k = 0 To UBound(lista)
    Obj d, lista(k), 90, 75 + k * 140, 45, 85
  Next
  For k = 0 To UBound(cus)
    Obj d, "CU0" & cus(k), 320, 70 + k * 130, 210, 80
    lista = Split(PACT(i), ",")
    For y = 0 To UBound(lista)
      If InStr(ACT(CInt(cus(k))), lista(y)) > 0 Then Con lista(y), "CU0" & cus(k), "UseCase", "", "", ""
    Next
  Next
  Fin d, "vista" & i
Next

' ---------------------------------------------------------------- modelo E-R
Const ER = "Diseño|Base de datos"
Sub Tabla(clave, nombre, campos)
  Dim cs, j, pr, est
  Elem clave, ER, "Class", nombre, "table", "", ""
  cs = Split(campos, ";")
  For j = 0 To UBound(cs)
    pr = Split(cs(j), ":")
    est = ""
    If UBound(pr) >= 2 Then est = pr(2)
    Attr clave, pr(0), pr(1), est, j
  Next
End Sub
Tabla "t:cla", "clasificacion", "codigo:TEXT:PK;nombre:TEXT;descripcion:TEXT"
Tabla "t:dep", "dependencia", "id:SERIAL:PK;nombre:TEXT;sigla:TEXT;nivel:SMALLINT;padre_id:INT:FK;alcance:TEXT;responsable:TEXT;cargo:TEXT"
Tabla "t:edi", "edificio", "id:SERIAL:PK;codigo:TEXT;nombre:TEXT;uso:TEXT:FK;sede:TEXT;nro_pisos:SMALLINT;area_m2:NUMERIC;fuente:TEXT;geom:POLYGON(4326)"
Tabla "t:ofi", "oficina", "id:SERIAL:PK;codigo:TEXT;nombre:TEXT;nombre_alterno:TEXT;sigla:TEXT;clasificacion:TEXT:FK;dependencia_id:INT:FK;edificio_id:INT:FK;funcion:TEXT;tramites:TEXT;indicaciones:TEXT;responsable:TEXT;horario:TEXT;telefono:TEXT;email:TEXT;foto:TEXT;precision_m:NUMERIC;metodo_captura:TEXT;fecha_captura:DATE;geom:POINT(4326)"
Tabla "t:pun", "punto", "id:SERIAL:PK;tipo:TEXT;subtipo:TEXT;nombre:TEXT;descripcion:TEXT;edificio_id:INT:FK;fuente:TEXT;fecha:DATE;geom:POINT(4326)"
Tabla "t:zon", "zona", "id:SERIAL:PK;tipo:TEXT;nombre:TEXT;detalle:TEXT;area_m2:NUMERIC;fuente:TEXT;geom:POLYGON(4326)"
Tabla "t:via", "via", "id:SERIAL:PK;tipo:TEXT;nombre:TEXT;superficie:TEXT;longitud_m:NUMERIC;fuente:TEXT;geom:LINESTRING(4326)"
Set d = Dia(ER, "Modelo entidad-relación", "Logical")
Obj d, "t:cla", 40, 30, 230, 110
Obj d, "t:dep", 40, 470, 230, 200
Obj d, "t:edi", 380, 30, 250, 220
Obj d, "t:ofi", 380, 330, 270, 410
Obj d, "t:pun", 760, 30, 250, 220
Obj d, "t:zon", 760, 330, 250, 180
Obj d, "t:via", 760, 560, 250, 180
Con "t:edi", "t:cla", "Association", "uso", "0..*", "1"
Con "t:ofi", "t:cla", "Association", "clasificación", "0..*", "1"
Con "t:ofi", "t:dep", "Association", "pertenece a", "0..*", "1"
Con "t:ofi", "t:edi", "Association", "está en", "0..*", "0..1"
Con "t:pun", "t:edi", "Association", "está en", "0..*", "0..1"
Con "t:dep", "t:dep", "Association", "depende de", "0..*", "0..1"
Fin d, "er"

' ================================================================ ADLI + PUDS (extensión)
Dim gD, gN, gY0, gIdd
gY0 = 110
Sub ConE(de, a, tipo, nombre, est, cd, ca, agr)
  On Error Resume Next
  Dim c
  Set c = dEl(de).Connectors.AddNew(nombre, tipo)
  c.SupplierID = dEl(a).ElementID
  If est <> "" Then c.Stereotype = est
  c.Update
  If cd <> "" Then
    c.ClientEnd.Cardinality = cd
    c.ClientEnd.Update
  End If
  If ca <> "" Then
    c.SupplierEnd.Cardinality = ca
    If agr > 0 Then c.SupplierEnd.Aggregation = agr
    c.SupplierEnd.Update
  End If
  dEl(de).Connectors.Refresh
  dKeep(CStr(c.ConnectorID)) = 1
  Chk "ConE " & de & " " & a
End Sub
Sub A2(clave, vis, nombre, tipo, est, pos)
  On Error Resume Next
  Dim a
  Set a = dEl(clave).Attributes.AddNew(nombre, tipo)
  If est <> "" Then a.Stereotype = est
  a.Visibility = vis
  a.Pos = pos
  a.Update
  Chk "A2 " & clave
End Sub
Sub M2(clave, nombre, ret, params, est, pos)
  On Error Resume Next
  Dim m, ps, i, pr, q
  Set m = dEl(clave).Methods.AddNew(nombre, ret)
  m.Visibility = "Public"
  If est <> "" Then m.Stereotype = est
  m.Pos = pos
  m.Update
  If params <> "" Then
    ps = Split(params, ";")
    For i = 0 To UBound(ps)
      pr = Split(ps(i), ":")
      Set q = m.Parameters.AddNew(pr(0), pr(1))
      q.Update
    Next
  End If
  Chk "M2 " & clave
End Sub
Sub Lit(clave, valores)
  Dim v, i
  v = Split(valores, ",")
  For i = 0 To UBound(v)
    A2 clave, "Public", v(i), "", "enum", i
  Next
End Sub
Sub Sub_(clave, n)
  On Error Resume Next
  dEl(clave).Subtype = n
  dEl(clave).Update
  Chk "Subtype " & clave
End Sub

' ---------- secuencias
Function YM(n)
  YM = 126 + (n - 1) * 36
End Function
Sub Life(clave, ruta, nombre, tipo, col, alto)
  On Error Resume Next
  If tipo = "Actor" Then
    Dim nk
    nk = "act" & gIdd & clave
    Elem nk, "Diseño|Lógica|" & UCase(Replace(gIdd, "sq", "CU0")), "Actor", dEl(clave).Name, "", "", ""
    Set dEl(clave) = dEl(nk)
    Obj gD, clave, 150 + col * 210, 40, 40, 70
  Else
    Elem clave, ruta, "Sequence", nombre, "", "", ""
    Obj gD, clave, 110 + col * 210, 40, 160, alto
  End If
End Sub
Sub Msg(de, a, texto, ret)
  On Error Resume Next
  Dim c, y, s
  gN = gN + 1
  y = YM(gN)
  Set c = dEl(de).Connectors.AddNew(texto, "Sequence")
  c.SupplierID = dEl(a).ElementID
  c.SequenceNo = gN
  c.DiagramID = gD.DiagramID
  c.Update
  dKeep(CStr(c.ConnectorID)) = 1
  s = "UPDATE t_connector SET PtStartY=" & (-y) & ", PtEndY=" & (-y)
  If ret Then s = s & ", PDATA4='1'"
  r.Execute s & " WHERE Connector_ID=" & c.ConnectorID
  Chk "Msg " & texto
End Sub
' tipo: 0 alt, 1 opt, 4 loop ; guardas "g1|g2" ; m1..m2 mensajes ; corte = primer mensaje de la 2a guarda
Sub Fragmento(clave, ruta, tipo, guardas, m1, m2, corte, c1, c2)
  On Error Resume Next
  Dim e, g, pa, t, b
  Elem clave, ruta, "InteractionFragment", "", "", "", ""
  Set e = dEl(clave)
  e.Subtype = tipo
  e.Update
  t = YM(m1) - 16
  b = YM(m2) + 22
  g = Split(guardas, "|")
  Set pa = e.Partitions.AddNew(CStr(g(0)), "")
  If UBound(g) > 0 Then
    pa.Size = YM(corte) - 12 - t
    e.Partitions.Refresh
    Set pa = e.Partitions.AddNew(CStr(g(1)), "")
    pa.Size = b - (YM(corte) - 12)
  Else
    pa.Size = b - t
  End If
  Dim x1, x2
  x1 = 15
  If c1 > 0 Then x1 = c1 * 210 + 115
  x2 = c2 * 210 + 280
  e.Notes = "rect:" & x1 & "," & t & "," & x2 & "," & b & ";" & gIdd
  e.Update
  Obj gD, clave, x1, t, x2 - x1, b - t
  Chk "Frag " & clave
End Sub
Function SeqDia(idd, titulo)
  Set gD = Dia("Diseño|Lógica|" & idd, titulo, "Sequence")
  gD.ExtendedStyle = "HideParents=1;"
  gD.Update
  gIdd = "sq" & CInt(Right(idd, 2))
  gN = 0
  Set SeqDia = gD
End Function

' ---------- máquina de estados
Sub Tr(de, a, ev, gu, ac)
  On Error Resume Next
  Dim c
  Set c = dEl(de).Connectors.AddNew("", "StateFlow")
  c.SupplierID = dEl(a).ElementID
  c.TransitionEvent = ev
  c.TransitionGuard = gu
  c.TransitionAction = ac
  c.Update
  dKeep(CStr(c.ConnectorID)) = 1
  Chk "Tr " & de & " " & a
End Sub

' ---------- interfaces embebidas
Sub Puerto(clave, comp, nombre, tipo)
  On Error Resume Next
  Dim e
  Set e = dEl(comp).EmbeddedElements.AddNew(nombre, tipo)
  e.Update
  dEl(comp).EmbeddedElements.Refresh
  dEl.Add clave, e
  Chk "Puerto " & clave
End Sub

Dim P
' ================================================================ A1. DESPLIEGUE (UML 2.5)
P = "Diseño|Arquitectura|Despliegue"
Elem "x:cel", P, "Node", "Celular del visitante", "device", "", ""
Elem "x:celnav", P, "ExecutionEnvironment", "Navegador del celular", "", "x:cel", ""
Elem "x:celspa", P, "Artifact", "index.html + app.js + ui.js + estatico.js", "", "x:celnav", ""
Elem "x:pc", P, "Node", "Computadora del visitante", "device", "", ""
Elem "x:pcnav", P, "ExecutionEnvironment", "Navegador web", "", "x:pc", ""
Elem "x:pcspa", P, "Artifact", "index.html + app.js + ui.js + estatico.js", "", "x:pcnav", ""
Elem "x:gh", P, "Node", "GitHub Pages (rama gh-pages)", "external", "", ""
Elem "x:site", P, "Artifact", "site/ (HTML, JS, datos/*.json, descargas)", "", "x:gh", ""
Elem "x:osm", P, "Node", "OpenStreetMap · tile.openstreetmap.org", "external", "", ""
Elem "x:cdn", P, "Node", "cdnjs (Cloudflare) · Leaflet 1.9.4", "external", "", ""
Elem "x:gf", P, "Node", "Google Fonts", "external", "", ""
Elem "x:gm", P, "Node", "Google Maps (ruta a pie)", "external", "", ""
Elem "x:dev", P, "Node", "Equipo del grupo (macOS, local)", "device", "", ""
Elem "x:devnav", P, "ExecutionEnvironment", "Navegador web (localhost)", "", "x:dev", ""
Elem "x:pub", P, "Artifact", "scripts/publicar_estatico.py", "", "x:dev", ""
Elem "x:dc", P, "ExecutionEnvironment", "Docker Compose", "", "x:dev", ""
Elem "x:capi", P, "ExecutionEnvironment", "contenedor api (python:3.12-slim)", "", "x:dc", ""
Elem "x:api", P, "Artifact", "api.main:app · Uvicorn :8000 (publicado :8042) · rutas / , /static, /api/*", "", "x:capi", ""
Elem "x:cdb", P, "ExecutionEnvironment", "contenedor db (postgis/postgis:16-3.4)", "", "x:dc", ""
Elem "x:db", P, "Artifact", "sig · PostgreSQL 16 + PostGIS 3.4 :5432 (publicado :5442)", "database", "x:cdb", ""
Set d = Dia(P, "Diagrama de despliegue", "Deployment")
Obj d, "x:cel", 20, 20, 330, 190
Obj d, "x:celnav", 40, 75, 290, 120
Obj d, "x:celspa", 55, 120, 260, 60
Obj d, "x:pc", 20, 260, 330, 190
Obj d, "x:pcnav", 40, 315, 290, 120
Obj d, "x:pcspa", 55, 360, 260, 60
Obj d, "x:gh", 470, 20, 330, 150
Obj d, "x:site", 490, 80, 290, 70
Obj d, "x:osm", 470, 210, 330, 70
Obj d, "x:cdn", 470, 300, 330, 70
Obj d, "x:gf", 470, 390, 330, 70
Obj d, "x:gm", 470, 480, 330, 70
Obj d, "x:dev", 920, 20, 620, 560
Obj d, "x:pub", 940, 80, 270, 70
Obj d, "x:devnav", 1240, 75, 280, 80
Obj d, "x:dc", 940, 190, 580, 370
Obj d, "x:capi", 960, 240, 260, 300
Obj d, "x:api", 975, 300, 230, 110
Obj d, "x:cdb", 1240, 240, 260, 300
Obj d, "x:db", 1255, 300, 230, 110
ConE "x:celnav", "x:gh", "CommunicationPath", "HTTPS :443", "", "", "", 0
ConE "x:pcnav", "x:gh", "CommunicationPath", "HTTPS :443", "", "", "", 0
ConE "x:celnav", "x:osm", "CommunicationPath", "HTTPS :443 (teselas)", "", "", "", 0
ConE "x:pcnav", "x:osm", "CommunicationPath", "HTTPS :443 (teselas)", "", "", "", 0
ConE "x:pcnav", "x:cdn", "CommunicationPath", "HTTPS :443", "", "", "", 0
ConE "x:celnav", "x:cdn", "CommunicationPath", "HTTPS :443", "", "", "", 0
ConE "x:pcnav", "x:gf", "CommunicationPath", "HTTPS :443", "", "", "", 0
ConE "x:celnav", "x:gm", "Dependency", "HTTPS :443 (opcional, Cómo llegar)", "", "", "", 0
ConE "x:devnav", "x:api", "CommunicationPath", "HTTP :8042 (edición del equipo)", "", "", "", 0
ConE "x:api", "x:db", "CommunicationPath", "TCP :5432 (red interna Docker)", "", "", "", 0
ConE "x:pub", "x:api", "CommunicationPath", "HTTP :8042", "", "", "", 0
ConE "x:pub", "x:gh", "CommunicationPath", "git push HTTPS :443", "", "", "", 0
Fin d, "despliegue"

' ================================================================ A2. PAQUETES EN 4 CAPAS
P = "Diseño|Arquitectura|Capas"
Elem "k1", P, "Package", "Capa específica de la aplicación", "", "", ""
Elem "k2", P, "Package", "Capa general de la aplicación", "", "", ""
Elem "k3", P, "Package", "Capa intermedia", "", "", ""
Elem "k4", P, "Package", "Capa de software del sistema", "", "", ""
Dim L1, L2, L3, L4, j
L1 = Array("Búsqueda de oficinas por trámite", "Fichas de oficinas", "Consultas espaciales del campus", "Digitalización de la capa VR1", "Portada y tablero", "Modo estático (estatico.js)")
L2 = Array("Control de acceso por token", "Exportación CSV / GeoJSON / Shapefile", "Tabla de infraestructura (reportes)", "Publicación estática", "Compartir enlace")
L3 = Array("FastAPI 0.115.6", "Uvicorn 0.32.1", "Pydantic", "psycopg 3.2.3", "pyshp 2.3.1", "Leaflet 1.9.4")
L4 = Array("Python 3.12 (Debian slim)", "PostgreSQL 16", "PostGIS 3.4 + unaccent", "Docker / Docker Compose", "Navegador web", "GitHub Pages (HTTPS)")
For j = 0 To UBound(L1): Elem "k1_" & j, P & "|Capa específica de la aplicación", "Package", L1(j), "subsystem", "", "": Next
For j = 0 To UBound(L2): Elem "k2_" & j, P & "|Capa general de la aplicación", "Package", L2(j), "subsystem", "", "": Next
For j = 0 To UBound(L3): Elem "k3_" & j, P & "|Capa intermedia", "Package", L3(j), "middleware", "", "": Next
For j = 0 To UBound(L4): Elem "k4_" & j, P & "|Capa de software del sistema", "Package", L4(j), "system software", "", "": Next
Set d = Dia(P, "Paquetes en 4 capas", "Package")
Obj d, "k1", 20, 20, 1300, 300
Obj d, "k2", 20, 380, 1300, 170
Obj d, "k3", 20, 610, 1300, 170
Obj d, "k4", 20, 840, 1300, 170
For j = 0 To UBound(L1): Obj d, "k1_" & j, 60 + (j Mod 3) * 420, 65 + (j \ 3) * 125, 360, 100: Next
For j = 0 To UBound(L2): Obj d, "k2_" & j, 40 + j * 255, 430, 235, 100: Next
For j = 0 To UBound(L3): Obj d, "k3_" & j, 40 + j * 212, 660, 195, 100: Next
For j = 0 To UBound(L4): Obj d, "k4_" & j, 40 + j * 212, 890, 195, 100: Next
ConE "k1", "k2", "Dependency", "", "use", "", "", 0
ConE "k2", "k3", "Dependency", "", "use", "", "", 0
ConE "k3", "k4", "Dependency", "", "use", "", "", 0
Fin d, "capas"

' ================================================================ ANÁLISIS: boundary / control / entity
P = "Análisis|Clases de análisis"
Elem "b1", P, "Class", "IU_Portada", "boundary", "", "web/portada.js"
Elem "b2", P, "Class", "IU_Mapa", "boundary", "", "web/app.js"
Elem "b3", P, "Class", "IU_Ficha", "boundary", "", "web/ui.js"
Elem "b4", P, "Class", "IU_Datos", "boundary", "", "web/app.js (pestaña Datos)"
Elem "b5", P, "Class", "IU_Edicion", "boundary", "", "web/app.js (Acceso del equipo)"
Elem "c1", P, "Class", "CtrlBusqueda", "control", "", "api/main.py:83-108"
Elem "c2", P, "Class", "CtrlConsultaEspacial", "control", "", "api/main.py:110-186"
Elem "c3", P, "Class", "CtrlEdicion", "control", "", "api/main.py:277-323"
Elem "c4", P, "Class", "CtrlExportacion", "control", "", "api/main.py:215-252"
Elem "e1", P, "Class", "Oficina", "entity", "", ""
Elem "e2", P, "Class", "Dependencia", "entity", "", ""
Elem "e3", P, "Class", "Edificio", "entity", "", ""
Elem "e4", P, "Class", "Zona", "entity", "", ""
Elem "e5", P, "Class", "Via", "entity", "", ""
Elem "e6", P, "Class", "Punto", "entity", "", ""
Set d = Dia(P, "Clases de análisis", "Analysis")
For j = 1 To 5: Obj d, "b" & j, 40 + (j - 1) * 220, 40, 110, 90: Next
For j = 1 To 4: Obj d, "c" & j, 100 + (j - 1) * 260, 250, 110, 90: Next
For j = 1 To 6: Obj d, "e" & j, 20 + (j - 1) * 190, 460, 110, 90: Next
ConE "b1", "c1", "Association", "", "", "", "", 0
ConE "b2", "c1", "Association", "", "", "", "", 0
ConE "b2", "c2", "Association", "", "", "", "", 0
ConE "b3", "c2", "Association", "", "", "", "", 0
ConE "b4", "c4", "Association", "", "", "", "", 0
ConE "b5", "c3", "Association", "", "", "", "", 0
ConE "c1", "e1", "Association", "", "", "", "", 0
ConE "c1", "e2", "Association", "", "", "", "", 0
ConE "c2", "e1", "Association", "", "", "", "", 0
ConE "c2", "e3", "Association", "", "", "", "", 0
ConE "c2", "e4", "Association", "", "", "", "", 0
ConE "c2", "e6", "Association", "", "", "", "", 0
ConE "c3", "e1", "Association", "", "", "", "", 0
ConE "c3", "e6", "Association", "", "", "", "", 0
ConE "c4", "e5", "Association", "", "", "", "", 0
ConE "c4", "e3", "Association", "", "", "", "", 0
Fin d, "analisis"

' ================================================================ D. CLASES DE DISEÑO
P = "Diseño|Datos|Clases"
Elem "g0", P, "Class", "ElementoGeografico", "", "", "Superclase de diseño: toda capa tiene id y geometría WGS 84"
dEl("g0").Abstract = "1": dEl("g0").Update
A2 "g0", "Protected", "id", "int", "", 0
A2 "g0", "Protected", "geom", "Geometry(4326)", "", 1
Elem "g1", P, "Class", "Oficina", "", "", ""
A2 "g1", "Private", "codigo", "String", "", 0
A2 "g1", "Private", "nombre", "String", "", 1
A2 "g1", "Private", "nombreAlterno", "String", "", 2
A2 "g1", "Private", "sigla", "String", "", 3
A2 "g1", "Private", "funcion", "String", "", 4
A2 "g1", "Private", "tramites", "String", "", 5
A2 "g1", "Private", "indicaciones", "String", "", 6
A2 "g1", "Private", "responsable", "String", "", 7
A2 "g1", "Private", "horario", "String", "", 8
A2 "g1", "Private", "email", "String", "", 9
A2 "g1", "Private", "foto", "String", "", 10
A2 "g1", "Private", "precisionM", "Decimal", "", 11
A2 "g1", "Private", "fechaCaptura", "Date", "", 12
A2 "g1", "Private", "verificacion", "Verificacion", "", 13
M2 "g1", "asignarEdificio", "void", "", "", 0
M2 "g1", "mover", "void", "lat:float;lon:float", "", 1
M2 "g1", "editar", "Oficina", "cambios:dict", "", 2
Elem "g2", P, "Class", "Edificio", "", "", ""
A2 "g2", "Private", "codigo", "String", "", 0
A2 "g2", "Private", "nombre", "String", "", 1
A2 "g2", "Private", "sede", "String", "", 2
A2 "g2", "Private", "nroPisos", "int", "", 3
A2 "g2", "Private", "areaM2", "Decimal", "", 4
A2 "g2", "Private", "fuente", "String", "", 5
M2 "g2", "calcularArea", "Decimal", "", "", 0
Elem "g3", P, "Class", "Zona", "", "", ""
A2 "g3", "Private", "tipo", "TipoZona", "", 0
A2 "g3", "Private", "nombre", "String", "", 1
A2 "g3", "Private", "areaM2", "Decimal", "", 2
A2 "g3", "Private", "fuente", "String", "", 3
M2 "g3", "calcularArea", "Decimal", "", "", 0
Elem "g4", P, "Class", "Via", "", "", ""
A2 "g4", "Private", "tipo", "TipoVia", "", 0
A2 "g4", "Private", "nombre", "String", "", 1
A2 "g4", "Private", "longitudM", "Decimal", "", 2
A2 "g4", "Private", "fuente", "String", "", 3
M2 "g4", "calcularLongitud", "Decimal", "", "", 0
Elem "g5", P, "Class", "Punto", "", "", ""
A2 "g5", "Private", "tipo", "TipoPunto", "", 0
A2 "g5", "Private", "subtipo", "String", "", 1
A2 "g5", "Private", "nombre", "String", "", 2
A2 "g5", "Private", "fuente", "String", "", 3
A2 "g5", "Private", "fecha", "Date", "", 4
M2 "g5", "asignarEdificio", "void", "", "", 0
Elem "g6", P, "Class", "Dependencia", "", "", ""
A2 "g6", "Private", "id", "int", "", 0
A2 "g6", "Private", "nombre", "String", "", 1
A2 "g6", "Private", "sigla", "String", "", 2
A2 "g6", "Private", "nivel", "int", "", 3
A2 "g6", "Private", "alcance", "Alcance", "", 4
A2 "g6", "Private", "responsable", "String", "", 5
M2 "g6", "rutaJerarquica", "String", "", "", 0
Elem "g7", P, "Class", "Clasificacion", "", "", ""
A2 "g7", "Private", "codigo", "String", "", 0
A2 "g7", "Private", "nombre", "String", "", 1
A2 "g7", "Private", "descripcion", "String", "", 2
Elem "n1", P, "Enumeration", "Verificacion", "", "", ""
Lit "n1", "campo,grupo"
Elem "n2", P, "Enumeration", "TipoZona", "", "", ""
Lit "n2", "campus,cancha,jardin,parqueo"
Elem "n3", P, "Enumeration", "TipoVia", "", "", ""
Lit "n3", "sendero,via_interna,escalera"
Elem "n4", P, "Enumeration", "TipoPunto", "", "", ""
Lit "n4", "entrada,extintor,servicio"
Elem "n5", P, "Enumeration", "Alcance", "", "", ""
Lit "n5", "seguro,condicional"
Set d = Dia(P, "Diagrama de clases de diseño", "Logical")
Obj d, "g0", 600, 20, 200, 90
Obj d, "g1", 40, 330, 260, 340
Obj d, "g2", 400, 330, 220, 170
Obj d, "g3", 940, 330, 200, 130
Obj d, "g4", 1200, 330, 200, 130
Obj d, "g5", 680, 330, 200, 150
Obj d, "g6", 40, 800, 240, 170
Obj d, "g7", 400, 800, 210, 100
Obj d, "n1", 680, 600, 150, 80
Obj d, "n2", 860, 600, 150, 100
Obj d, "n3", 1040, 600, 150, 90
Obj d, "n4", 1220, 600, 150, 90
Obj d, "n5", 680, 760, 150, 80
For j = 1 To 5: ConE "g" & j, "g0", "Generalization", "", "", "", "", 0: Next
ConE "g1", "g6", "Association", "pertenece a", "", "0..*", "1", 0
ConE "g1", "g7", "Association", "se clasifica en", "", "0..*", "1", 0
ConE "g2", "g7", "Association", "uso", "", "0..*", "1", 0
ConE "g1", "g2", "Association", "está en", "", "0..*", "0..1", 0
ConE "g5", "g2", "Association", "está en", "", "0..*", "0..1", 0
ConE "g6", "g6", "Association", "compone", "", "0..*", "0..1", 2
Fin d, "clases"

' ================================================================ L. SECUENCIAS (una por CU)
Dim R0
R0 = "Diseño|Lógica"
' CU01
SeqDia "CU01", "Secuencia CU01: Buscar oficina por trámite"
Life "V", "", "", "Actor", 0, 0
Life "s1a", R0 & "|CU01", ":IU_Mapa", "", 1, 520
Life "s1b", R0 & "|CU01", ":CtrlBusqueda", "", 2, 520
Life "s1c", R0 & "|CU01", ":PostgreSQL", "", 3, 520
Msg "V", "s1a", "buscar(texto)", False
Msg "s1a", "s1b", "GET /api/oficinas?texto=...", False
Msg "s1b", "s1c", "SELECT ... unaccent(..) ILIKE ... ORDER BY relevancia", False
Msg "s1c", "s1b", "filas", True
Msg "s1b", "s1a", "FeatureCollection", True
Msg "s1a", "s1a", "listaOficinas() y encuadrar mapa", False
Msg "s1a", "V", "Sin resultados + sugerencias", True
Fragmento "f1", R0 & "|CU01", 0, "hay resultados|sin resultados", 6, 7, 7, 0, 1
Fin gD, "sq1"
' CU02
SeqDia "CU02", "Secuencia CU02: Consultar ficha de la oficina"
Life "V", "", "", "Actor", 0, 0
Life "s2a", R0 & "|CU02", ":IU_Ficha", "", 1, 560
Life "s2b", R0 & "|CU02", ":CtrlConsultaEspacial", "", 2, 560
Life "s2c", R0 & "|CU02", ":PostgreSQL", "", 3, 560
Msg "V", "s2a", "seleccionarOficina(id)", False
Msg "s2a", "s2b", "GET /api/oficinas/{id}", False
Msg "s2b", "s2c", "SELECT ficha (JOIN dependencia, clasificacion, edificio)", False
Msg "s2c", "s2b", "fila", True
Msg "s2b", "s2a", "Feature oficina", True
Msg "s2a", "s2b", "GET /api/oficinas/{id}/servicios-cercanos", False
Msg "s2b", "s2c", "ORDER BY geom <-> oficina LIMIT 1 (por tipo)", False
Msg "s2c", "s2b", "entrada, baño, extintor", True
Msg "s2b", "s2a", "servicios", True
Msg "s2a", "s2a", "mostrar ''Ten en cuenta''", False
Fragmento "f2", R0 & "|CU02", 1, "indicaciones no vacías", 10, 10, 0, 0, 1
Fin gD, "sq2"
' CU03
SeqDia "CU03", "Secuencia CU03: Obtener ruta a pie"
Life "V", "", "", "Actor", 0, 0
Life "s3a", R0 & "|CU03", ":IU_Ficha", "", 1, 600
Life "s3b", R0 & "|CU03", ":CtrlRuta", "", 2, 600
Life "s3x", R0 & "|CU03", ":OSRM (rutas OpenStreetMap)", "", 3, 600
Msg "V", "s3a", "pulsar ''Cómo llegar''", False
Msg "s3a", "s3b", "trazarRuta(destino)", False
Msg "s3b", "s3b", "getCurrentPosition() (GPS)", False
Msg "s3b", "s3b", "armarGrafo(vías) y Dijkstra hasta la oficina", False
Msg "s3b", "s3x", "GET /route/v1/foot (origen, entrada del campus)", False
Msg "s3x", "s3b", "tramo por calles + metros", True
Msg "s3b", "s3a", "ruta, minutos y metros", True
Msg "s3a", "V", "dibujar ruta y tarjeta (Google Maps como alternativa)", True
Fragmento "f3", R0 & "|CU03", 1, "visitante fuera del campus", 5, 6, 0, 2, 3
Fin gD, "sq3"
' CU04
Elem "s4g", R0 & "|CU04", "Sequence", ":Geolocalización (navegador)", "", "", ""
SeqDia "CU04", "Secuencia CU04: Encontrar la oficina más cercana"
Life "V", "", "", "Actor", 0, 0
Life "s4a", R0 & "|CU04", ":IU_Mapa", "", 1, 560
Obj gD, "s4g", 530, 40, 160, 560
Life "s4b", R0 & "|CU04", ":CtrlConsultaEspacial", "", 3, 560
Life "s4c", R0 & "|CU04", ":PostgreSQL", "", 4, 560
Msg "V", "s4a", "Buscar más cercana", False
Msg "s4a", "s4g", "getCurrentPosition()", False
Msg "s4g", "s4a", "lat, lon", True
Msg "s4a", "s4a", "usar mapa.getCenter() (aprox)", False
Msg "s4a", "s4b", "GET /api/cercana?lat&lon&n=3", False
Msg "s4b", "s4c", "ORDER BY geom <-> punto LIMIT 3; ST_Distance(geography)", False
Msg "s4c", "s4b", "3 oficinas + distancia_m", True
Msg "s4b", "s4a", "FeatureCollection", True
Msg "s4a", "V", "lista con metros y minutos a pie", True
Fragmento "f4", R0 & "|CU04", 0, "permiso concedido|sin permiso o error", 3, 4, 4, 0, 2
Fin gD, "sq4"
' CU05
SeqDia "CU05", "Secuencia CU05: Consultar elementos en un radio o edificio"
Life "V", "", "", "Actor", 0, 0
Life "s5a", R0 & "|CU05", ":IU_Mapa", "", 1, 600
Life "s5b", R0 & "|CU05", ":CtrlConsultaEspacial", "", 2, 600
Life "s5c", R0 & "|CU05", ":PostgreSQL", "", 3, 600
Msg "V", "s5a", "elegir radio (100-1000 m)", False
Msg "s5a", "s5b", "GET /api/radio?lat&lon&metros", False
Msg "s5b", "s5c", "WHERE ST_DWithin(geom::geography, punto, metros)", False
Msg "s5c", "s5b", "oficinas y puntos", True
Msg "V", "s5a", "clic en edificio o zona", False
Msg "s5a", "s5b", "GET /api/contenido/{capa}/{id}", False
Msg "s5b", "s5c", "ST_DWithin(poligono, geom, 3 m), ST_Area(geography)", False
Msg "s5c", "s5b", "contenido + superficie", True
Msg "s5b", "s5a", "resultado", True
Msg "s5a", "V", "lista y resaltado en el mapa", True
Fragmento "f5", R0 & "|CU05", 0, "consulta por radio|consulta por polígono", 1, 8, 5, 0, 3
Fin gD, "sq5"
' CU06
SeqDia "CU06", "Secuencia CU06: Digitalizar elementos geográficos"
Life "A", "", "", "Actor", 0, 0
Life "s6a", R0 & "|CU06", ":IU_Edicion", "", 1, 600
Life "s6b", R0 & "|CU06", ":CtrlEdicion", "", 2, 600
Life "s6c", R0 & "|CU06", ":PostgreSQL", "", 3, 600
Msg "A", "s6a", "ingresar token", False
Msg "s6a", "s6b", "GET /api/admin/check (X-Admin-Token)", False
Msg "s6b", "s6a", "token verificado (secrets.compare_digest)", True
Msg "A", "s6a", "marcar en el mapa + atributos", False
Msg "s6a", "s6b", "POST /api/puntos {tipo, lat, lon}", False
Msg "s6b", "s6c", "INSERT punto (trigger asignar_edificio)", False
Msg "s6c", "s6b", "id", True
Msg "s6b", "s6a", "{id}", True
Msg "s6b", "s6a", "401 Token de edición inválido", True
Fragmento "f6", R0 & "|CU06", 0, "token válido|token inválido", 4, 9, 9, 0, 3
Fin gD, "sq6"
' CU07
SeqDia "CU07", "Secuencia CU07: Editar atributos de una oficina"
Life "A", "", "", "Actor", 0, 0
Life "s7a", R0 & "|CU07", ":IU_Edicion", "", 1, 520
Life "s7b", R0 & "|CU07", ":CtrlEdicion", "", 2, 520
Life "s7c", R0 & "|CU07", ":PostgreSQL", "", 3, 520
Msg "A", "s7a", "modificar campos y Guardar", False
Msg "s7a", "s7b", "PATCH /api/oficinas/{id} {cambios} (filtra EDITABLES)", False
Msg "s7b", "s7c", "UPDATE oficina SET ... WHERE id=%s", False
Msg "s7c", "s7b", "ok", True
Msg "s7b", "s7a", "ficha actualizada", True
Msg "s7b", "s7a", "422 Campos editables", True
Fragmento "f7", R0 & "|CU07", 0, "hay campos editables|ningún campo editable", 3, 6, 6, 0, 3
Fin gD, "sq7"
' CU08
Elem "s8x", R0 & "|CU08", "Sequence", ":ExportadorShapefile", "", "", ""
SeqDia "CU08", "Secuencia CU08: Tabla de infraestructura y exportación"
Life "A", "", "", "Actor", 0, 0
Life "s8a", R0 & "|CU08", ":IU_Datos", "", 1, 600
Life "s8b", R0 & "|CU08", ":CtrlExportacion", "", 2, 600
Obj gD, "s8x", 740, 40, 160, 600
Life "s8c", R0 & "|CU08", ":PostgreSQL", "", 4, 600
Msg "A", "s8a", "abrir pestaña Datos", False
Msg "s8a", "s8b", "GET /api/infraestructura", False
Msg "s8b", "s8c", "SELECT count, sum(area_m2), sum(longitud_m) por capa", False
Msg "s8c", "s8b", "resumen", True
Msg "s8b", "s8a", "tabla", True
Msg "A", "s8a", "descargar capa", False
Msg "s8a", "s8b", "GET /api/export/{tabla}.zip", False
Msg "s8b", "s8x", "a_zip(filas)", False
Msg "s8x", "s8b", ".shp .dbf .prj", True
Msg "s8b", "s8a", "ZIP", True
Fragmento "f8", R0 & "|CU08", 4, "por cada capa elegida", 6, 10, 0, 0, 3
Fin gD, "sq8"

' CU09
SeqDia "CU09", "Secuencia CU09: Consultar a la guía que habla"
Life "V", "", "", "Actor", 0, 0
Life "s9a", R0 & "|CU09", ":IU_Guia", "", 1, 640
Life "s9b", R0 & "|CU09", ":CtrlGuia", "", 2, 640
Life "s9c", R0 & "|CU09", ":PostgreSQL", "", 3, 640
Life "s9d", R0 & "|CU09", ":Ollama (IA local)", "", 4, 640
Msg "V", "s9a", "preguntar (voz o texto)", False
Msg "s9a", "s9b", "preguntar(texto)", False
Msg "s9b", "s9c", "buscar trámite exacto", False
Msg "s9c", "s9b", "oficina, ventanilla, costo", True
Msg "s9b", "s9d", "POST /api/preguntar", False
Msg "s9d", "s9b", "oficina elegida", True
Msg "s9b", "s9c", "validar oficina", False
Msg "s9b", "s9a", "respuesta corta", True
Msg "s9a", "V", "habla (Paulina) y abre la ficha", True
Msg "V", "s9a", "sí, quiero la ruta", False
Msg "s9a", "s9b", "rutaA(oficina)", False
Msg "s9b", "s9a", "ruta dibujada", True
Fragmento "f9", R0 & "|CU09", 1, "pregunta libre (sin trámite exacto)", 5, 7, 0, 2, 4
Fragmento "f9b", R0 & "|CU09", 1, "el visitante acepta la ruta", 10, 12, 0, 0, 2
Fin gD, "sq9"

' ================================================================ L. MÁQUINAS DE ESTADOS
P = "Diseño|Lógica|Estados"
Elem "m0", P, "StateNode", " ", "", "", ""
Sub_ "m0", 3
Elem "m1", P, "State", "Digitalizada", "", "", ""
M2 "m1", "asignar código VR1-nnn", "", "", "entry", 0
M2 "m1", "asignar edificio (trigger t_edif)", "", "", "entry", 1
Elem "m2", P, "State", "Confirmada por el grupo", "", "", ""
M2 "m2", "mostrar en el mapa público", "", "", "do", 0
Elem "m3", P, "State", "Verificada en campo", "", "", ""
M2 "m3", "mostrar foto e indicaciones", "", "", "do", 0
Set d = Dia(P, "Estados de Oficina", "Statechart")
Obj d, "m0", 20, 90, 30, 30
Obj d, "m1", 220, 50, 270, 110
Obj d, "m2", 700, 50, 270, 110
Obj d, "m3", 560, 300, 620, 110
Tr "m0", "m1", "crear", "token válido", "INSERT oficina"
Tr "m1", "m2", "editar(verificacion=grupo)", "token válido", "UPDATE oficina"
Tr "m2", "m3", "editar(verificacion=campo)", "levantamiento GPS", "UPDATE oficina"
Tr "m3", "m3", "mover(lat,lon)", "coordenadas válidas", "UPDATE geom; reasignar edificio"
Fin d, "st_oficina"
Elem "u0", P, "StateNode", " ", "", "", ""
Sub_ "u0", 3
Elem "u1", P, "State", "Registrado", "", "", ""
M2 "u1", "asignar edificio (trigger t_edif)", "", "", "entry", 0
M2 "u1", "mostrar en capa de puntos", "", "", "do", 0
Elem "u9", P, "StateNode", " ", "", "", ""
Sub_ "u9", 4
Set d = Dia(P, "Estados de Punto", "Statechart")
Obj d, "u0", 20, 90, 30, 30
Obj d, "u1", 220, 50, 270, 110
Obj d, "u9", 680, 90, 30, 30
Tr "u0", "u1", "crear", "token válido", "INSERT punto"
Tr "u1", "u9", "eliminar", "token válido", "DELETE punto"
Fin d, "st_punto"

' ================================================================ I. COMPONENTES
P = "Diseño|Interfaces|Componentes"
Elem "w1", P, "Component", "Aplicación web (index.html, app.js, ui.js, portada.js)", "", "", ""
Elem "w2", P, "Component", "Modo estático (estatico.js)", "", "", ""
Elem "w3", P, "Component", "API REST (api/main.py)", "", "", ""
Elem "w4", P, "Component", "Exportador Shapefile (api/shapefile_export.py)", "", "", ""
Elem "w5", P, "Component", "PostgreSQL 16 + PostGIS 3.4", "", "", ""
Elem "w6", P, "Component", "Servidor de teselas OSM", "", "", ""
Puerto "i1r", "w1", "IConsultasREST", "RequiredInterface"
Puerto "i6r", "w1", "ITeselas", "RequiredInterface"
Puerto "i1s", "w1", "IConsultasREST", "RequiredInterface"
Puerto "i1p", "w3", "IConsultasREST", "ProvidedInterface"
Puerto "i2p", "w2", "IConsultasREST", "ProvidedInterface"
Puerto "i3r", "w3", "ISQL", "RequiredInterface"
Puerto "i4r", "w3", "IExportarSHP", "RequiredInterface"
Puerto "i3p", "w5", "ISQL", "ProvidedInterface"
Puerto "i4p", "w4", "IExportarSHP", "ProvidedInterface"
Puerto "i6p", "w6", "ITeselas", "ProvidedInterface"
Set d = Dia(P, "Diagrama de componentes", "Component")
Obj d, "w6", 40, 20, 260, 80
Obj d, "w1", 40, 230, 260, 110
Obj d, "w2", 40, 450, 260, 90
Obj d, "w3", 560, 180, 240, 200
Obj d, "w5", 1000, 170, 260, 90
Obj d, "w4", 1000, 290, 260, 90
Obj d, "i6p", 162, 92, 16, 16
Obj d, "i6r", 162, 222, 16, 16
Obj d, "i1r", 292, 277, 16, 16
Obj d, "i1p", 552, 277, 16, 16
Obj d, "i1s", 162, 332, 16, 16
Obj d, "i2p", 162, 442, 16, 16
Obj d, "i3r", 792, 207, 16, 16
Obj d, "i3p", 992, 207, 16, 16
Obj d, "i4r", 792, 327, 16, 16
Obj d, "i4p", 992, 327, 16, 16
ConE "i1r", "i1p", "Assembly", "/api/* (JSON, GeoJSON)", "", "", "", 0
ConE "i1s", "i2p", "Assembly", "versión publicada", "", "", "", 0
ConE "i6r", "i6p", "Assembly", "HTTPS :443", "", "", "", 0
ConE "i3r", "i3p", "Assembly", "psycopg · TCP :5432", "", "", "", 0
ConE "i4r", "i4p", "Assembly", "a_zip()", "", "", "", 0
Fin d, "componentes"

r.CloseFile
r.Exit
Log "FIN"
