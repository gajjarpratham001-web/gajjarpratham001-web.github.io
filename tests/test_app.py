from streamlit.testing.v1 import AppTest


def test_streamlit_pages():
    app = AppTest.from_file("../streamlit_app.py", default_timeout=60).run()
    assert not app.exception
    assert len(app.sidebar.radio[0].options) == 16
    for title in app.sidebar.radio[0].options:
        app.sidebar.radio[0].set_value(title).run()
        assert not app.exception, title
        assert app.title[0].value == title
