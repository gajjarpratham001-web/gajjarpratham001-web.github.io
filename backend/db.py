import os
from functools import lru_cache

from sqlalchemy import create_engine, text


@lru_cache
def engine():
    return create_engine(os.environ["DATABASE_URL"], pool_pre_ping=True)


def query(sql, **args):
    with engine().connect() as con:
        return list(con.execute(text(sql), args).mappings())
