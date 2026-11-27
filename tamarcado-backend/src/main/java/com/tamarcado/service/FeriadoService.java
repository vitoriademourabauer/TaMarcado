package com.tamarcado.service;

import com.tamarcado.gateway.FeriadoGateway;
import java.time.LocalDate;
import java.util.List;

// Regra de servico para consulta de feriados usando o FeriadoGateway
public class FeriadoService {

    private final FeriadoGateway feriadoGateway;

    public FeriadoService(FeriadoGateway feriadoGateway) {
        this.feriadoGateway = feriadoGateway;
    }

    public List<String> buscarFeriadosNaData(LocalDate data) {
        return feriadoGateway.consultarFeriadosNaData(data);
    }
}