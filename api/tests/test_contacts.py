def make_contact(client, **overrides):
    payload = {
        "first_name": "Larissa",
        "last_name": "Okafor",
        "email": "larissa@example.com",
        **overrides,
    }
    return client.post("/api/contacts", json=payload)


def test_create_and_fetch_contact(client, company):
    response = make_contact(client, company_id=company["id"])
    assert response.status_code == 201
    contact = response.json()
    assert contact["status"] == "lead"
    assert contact["company"] == {"id": company["id"], "name": company["name"]}

    fetched = client.get(f"/api/contacts/{contact['id']}").json()
    assert fetched["email"] == "larissa@example.com"


def test_rejects_invalid_email(client):
    response = make_contact(client, email="not-an-email")
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "email"]


def test_rejects_duplicate_email(client):
    make_contact(client)
    assert make_contact(client, first_name="Outra").status_code == 409


def test_rejects_unknown_company(client):
    response = make_contact(client, company_id=999)
    assert response.status_code == 422


def test_search_matches_name_email_and_company(client, company):
    make_contact(client, company_id=company["id"])
    make_contact(client, first_name="Pedro", last_name="Vasconcelos", email="pedro@example.com")

    by_name = client.get("/api/contacts", params={"q": "larissa ok"}).json()
    by_company = client.get("/api/contacts", params={"q": "torrado"}).json()

    assert [c["first_name"] for c in by_name["items"]] == ["Larissa"]
    assert by_company["total"] == 1


def test_filter_by_status_and_sort(client):
    make_contact(client, first_name="Bruna", email="b@example.com", status="customer")
    make_contact(client, first_name="Ana", email="a@example.com", status="customer")
    make_contact(client, first_name="Caio", email="c@example.com", status="inactive")

    result = client.get("/api/contacts", params={"status": "customer", "sort": "-name"}).json()

    assert result["total"] == 2
    assert [c["first_name"] for c in result["items"]] == ["Bruna", "Ana"]


def test_update_and_delete(client):
    contact = make_contact(client).json()

    updated = client.patch(f"/api/contacts/{contact['id']}", json={"job_title": "CFO"})
    assert updated.json()["job_title"] == "CFO"

    assert client.delete(f"/api/contacts/{contact['id']}").status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 404
