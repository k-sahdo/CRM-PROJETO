def test_company_metrics(client, company):
    client.post(
        "/api/contacts",
        json={
            "first_name": "Pedro",
            "last_name": "Vasconcelos",
            "email": "pedro@example.com",
            "company_id": company["id"],
        },
    )
    for stage, value in [("lead", 1000), ("proposal", 2500), ("won", 9000)]:
        client.post(
            "/api/deals",
            json={
                "title": f"Deal {stage}",
                "stage": stage,
                "value": value,
                "company_id": company["id"],
            },
        )

    result = client.get(f"/api/companies/{company['id']}").json()

    assert result["contact_count"] == 1
    assert result["open_deal_value"] == 3500  # won deals are not "open"


def test_search_and_industry_filter(client):
    client.post("/api/companies", json={"name": "Lumen Arquitetura", "industry": "Arquitetura"})
    client.post("/api/companies", json={"name": "Padaria Trigo Fino", "industry": "Alimentação"})

    assert client.get("/api/companies", params={"q": "lumen"}).json()["total"] == 1
    assert client.get("/api/companies", params={"industry": "Alimentação"}).json()["total"] == 1
    assert client.get("/api/companies/industries").json() == ["Alimentação", "Arquitetura"]


def test_name_is_required(client):
    assert client.post("/api/companies", json={"name": "  "}).status_code == 422
