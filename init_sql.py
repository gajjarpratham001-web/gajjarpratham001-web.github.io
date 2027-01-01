"""Bootstrap the dedicated demonstration database on the isolated Compose network."""

import os

from sqlalchemy import URL, create_engine

from warehouse import sqlserver

if __name__ == "__main__":
    url = URL.create(
        "mssql+pymssql",
        username="sa",
        password=os.environ["MSSQL_SA_PASSWORD"],
        host="sqlserver",
        database="master",
    )
    with create_engine(url, isolation_level="AUTOCOMMIT").connect() as c:
        c.exec_driver_sql("IF DB_ID('Insight') IS NULL EXEC('CREATE DATABASE Insight')")
    os.environ["DATABASE_URL"] = url.set(database="Insight").render_as_string(
        hide_password=False
    )
    sqlserver()
