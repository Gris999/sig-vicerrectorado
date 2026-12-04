On Error Resume Next
Dim r, pi
Set r = CreateObject("EA.Repository")
r.OpenFile "C:\sig\sig.qea"
Set pi = r.GetProjectInterface()
Sub Recorrer(p)
  Dim q, e, d, i, o, sp, rc, k
  For Each q In p.Packages
    Recorrer q
  Next
  For Each e In p.Elements
    If e.Type = "InteractionFragment" And Left(e.Notes, 5) = "rect:" Then
      sp = Split(Mid(e.Notes, 6), ";")
      rc = Split(sp(0), ",")
      Set d = p.Diagrams.GetAt(0)
      For i = 0 To d.DiagramObjects.Count - 1
        Set o = d.DiagramObjects.GetAt(i)
        If o.ElementID = e.ElementID Then
          o.left = CInt(rc(0))
          o.right = CInt(rc(2))
          o.top = -CInt(rc(1))
          o.bottom = -CInt(rc(3))
          o.Update
        End If
      Next
      e.Notes = ""
      e.Update
      r.ReloadDiagram d.DiagramID
      pi.PutDiagramImageToFile d.DiagramGUID, "C:\sig\out\" & sp(1) & ".png", 1
    End If
  Next
End Sub
Recorrer r.Models.GetAt(0)
r.CloseFile
r.Exit
