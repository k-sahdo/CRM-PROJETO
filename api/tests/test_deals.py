def make_deal(client, title, stage="lead", value=1000, **extra):
    response = client.post(
        "/api/deals", json={"title": title, "stage": stage, "value": value, **extra}
    )
    assert response.status_code == 201, response.text
    return response.json()


def column(client, stage):
    deals = client.get("/api/deals", params={"stage": stage}).json()["items"]
    return [d["title"] for d in deals]


def test_new_deals_go_to_the_end_of_the_column(client):
    make_deal(client, "Alfa")
    make_deal(client, "Beta")
    assert column(client, "lead") == ["Alfa", "Beta"]


def test_value_is_returned_as_number(client):
    deal = make_deal(client, "Loja virtual", value=21000.5)
    assert deal["value"] == 21000.5


def test_rejects_negative_value_and_short_title(client):
    assert client.post("/api/deals", json={"title": "Ok", "value": -1}).status_code == 422
    assert client.post("/api/deals", json={"title": "x"}).status_code == 422


def test_move_between_columns_keeps_order(client):
    a = make_deal(client, "Alfa")
    make_deal(client, "Beta")
    make_deal(client, "Gama")
    make_deal(client, "Delta", stage="proposal")
    make_deal(client, "Épsilon", stage="proposal")

    moved = client.post(f"/api/deals/{a['id']}/move", json={"stage": "proposal", "position": 1})

    assert moved.json()["stage"] == "proposal"
    assert column(client, "lead") == ["Beta", "Gama"]
    assert column(client, "proposal") == ["Delta", "Alfa", "Épsilon"]


def test_move_inside_the_same_column(client):
    make_deal(client, "Alfa")
    make_deal(client, "Beta")
    c = make_deal(client, "Gama")

    client.post(f"/api/deals/{c['id']}/move", json={"stage": "lead", "position": 0})

    assert column(client, "lead") == ["Gama", "Alfa", "Beta"]


def test_position_past_the_end_is_clamped(client):
    a = make_deal(client, "Alfa")
    make_deal(client, "Beta", stage="won")

    moved = client.post(f"/api/deals/{a['id']}/move", json={"stage": "won", "position": 99})

    assert moved.json()["position"] == 1


def test_filters(client, company):
    make_deal(client, "Pequeno", value=500)
    make_deal(client, "Grande", value=90000, company_id=company["id"])
    make_deal(client, "Ganho", stage="won", value=5000)

    by_value = client.get("/api/deals", params={"min_value": 1000}).json()
    by_company = client.get("/api/deals", params={"q": "torrado"}).json()
    by_stages = client.get("/api/deals", params=[("stage", "lead"), ("stage", "won")]).json()

    assert {d["title"] for d in by_value["items"]} == {"Grande", "Ganho"}
    assert [d["title"] for d in by_company["items"]] == ["Grande"]
    assert by_stages["total"] == 3


def test_dashboard_summary(client):
    make_deal(client, "Aberto", value=1000)
    make_deal(client, "Ganho", stage="won", value=3000)
    make_deal(client, "Perdido", stage="lost", value=2000)

    summary = client.get("/api/dashboard").json()

    assert summary["open_value"] == 1000
    assert summary["won_value"] == 3000
    assert summary["win_rate"] == 0.5
    assert [s["stage"] for s in summary["stages"]] == [
        "lead",
        "qualified",
        "proposal",
        "negotiation",
        "won",
        "lost",
    ]
