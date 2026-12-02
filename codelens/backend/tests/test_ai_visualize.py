from api.ai_visualize import validate

def test_repair_generated_graph():
    def node(id,row,col):
        return {"id":id,"label":id,"detail":"","row":row,"column":col,"state":"normal"}
    step={"line":99,"explanation":"example","nodes":[node("a",0,0),node("b",0,0),node("a",3,3),node("c",99,-4)],"edges":[{"from":"a","to":"b","label":""},{"from":"b","to":"missing","label":""}],"values":[]}
    result=validate({"steps":[step]},"x = 1")["steps"][0]
    assert result["line"]==0
    assert len(result["nodes"])==3
    assert len({(n["row"],n["column"]) for n in result["nodes"]})==3
    assert all(0<=n["row"]<=12 and 0<=n["column"]<=12 for n in result["nodes"])
    assert len(result["edges"])==1
