from fastapi import FastAPI

from db import init_db
from Security.auth import router as auth_router
from routers.data import router as data_router

app = FastAPI(title="Activity Recognition API")


@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(auth_router)
app.include_router(data_router)
