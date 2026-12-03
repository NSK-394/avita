"""The only package that talks to Sethu (see CLAUDE.md: architecture rules).

base.py     SethuClient interface, SethuError, the live placeholder
mock.py     deterministic in-memory Sethu (SETHU_MODE=mock and every test)
calllog.py  LoggedSethu: logs every call, refuses claims outside the schemas
sdjwt.py    SD-JWT token helpers (standard format, shared by mock and attacks)
schemas.py  the schemas as registered on Sethu
ids.py      public Sethu identifiers (DIDs, schema IDs)
factory.py  picks the client for the configured mode
"""
