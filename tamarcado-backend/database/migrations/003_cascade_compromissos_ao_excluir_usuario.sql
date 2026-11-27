DELETE c
FROM tamarcado_compromissos c
LEFT JOIN tamarcado_usuarios u ON u.id = c.usuario_id
WHERE u.id IS NULL;

ALTER TABLE tamarcado_compromissos
    ADD CONSTRAINT fk_tamarcado_compromisso_usuario_cascade
    FOREIGN KEY (usuario_id)
    REFERENCES tamarcado_usuarios (id)
    ON DELETE CASCADE;
