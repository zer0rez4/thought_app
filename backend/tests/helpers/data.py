DEFAULT_USER = {
    'email': 'test@gmail.com',
    'password': '12345678',
    'name': 'Test'
}


DEFAULT_DB_USER = {
    **DEFAULT_USER,
    'is_private': False,
    'is_active': True,
    'email_verified': True
}


DEFAULT_THOUGHT = {
    'text': 'deffault test text',
    'is_public': True
}