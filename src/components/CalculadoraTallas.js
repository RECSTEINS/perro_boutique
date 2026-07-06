import { useState, useMemo } from "react";
import { Box, Stack, Grid, Flex, Text, Input, Circle } from "@chakra-ui/react";
import { calcularTalla } from "../utils/calcularTalla";

function aNumero(texto){
    const limpio = texto.trim().replace(',', '.');
    if(limpio === '') return undefined;
    const n = parseFloat(limpio);
    return Number.isNaN(n) ? undefined : n;
}

const CAMPOS = [
    {key: 'largo', label: 'Largo (cm)', placeholder: 'ej. 40'},
    {key: 'cuello', label: 'Cuello (cm)', placeholder: 'ej. 35'},
    {key: 'pecho', label: 'Pecho (cm)', placeholder: 'ej. 55'}
];

function textoDetalle(d){
    if(d.estado === 'bajo') return 'menor que XS';
    if(d.estado === 'alto') return 'mayor que XL';
    if(d.estado === 'hueco') return `${d.talla} (entre tallas → la mayor)`;
    return d.talla;
}

function CalculadoraTallas(){
    const [valores, setValores] = useState({largo: '', cuello: '', pecho: ''});
    const handleChange = (key) => (e) => {
        setValores((prev) => ({...prev, [key]: e.target.value}));
    };

    const resultado = useMemo(() => calcularTalla({
        largo: aNumero(valores.largo),
        cuello: aNumero(valores.cuello),
        pecho: aNumero(valores.pecho)
    }), [valores]);

    return(
        <Box
            bg="white"
            borderWidth="2px"
            borderColor="brand.purpleLight"
            borderRadius="card"
            p={{base: 5, md: 6}}
        >
            <Stack gap={1} mb={5}>
                <Text fontFamily="heading" fontSize="lg" fontWeight="600" color="brand.purple">
                    🧮 Calculadora de talla
                </Text>
                <Text fontSize="sm" color="brand.purpleSoft">
                    Ingresa las medidas de tu perrito en centímetros. Puedes llenar solo las que tengas.
                </Text>
            </Stack>

            <Grid templateColumns={{base: '1fr', sm: 'repeat(3, 1fr)'}} gap={3} mb={5}>
                {CAMPOS.map((campo) => (
                    <Stack key={campo.key} gap={1}>
                        <Text fontSize="xs" color="brand.purpleSoft" fontWeight="600">
                            {campo.label}
                        </Text>
                        <Input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step={0.5}
                            placeholder={campo.placeholder}
                            value={valores[campo.key]}
                            onChange={handleChange(campo.key)}
                            bg="brand.cream"
                            borderColor="brand.purpleLight"
                            borderRadius="lg"
                            fontSize="sm"
                            _hover={{borderColor:'brand.purple'}}
                            _focus={{borderColor:'brand.purple', boxShadow: '0 0 0 1px var(--chakra-colors-brand-purple)'}}
                        />
                    </Stack>
                ))}
            </Grid>

            <Resultado resultado={resultado}/>
        </Box>
    );
}

function Resultado({ resultado }){
    const { recomendada, detalles, hayConflicto, hayFueraDeRango, sinDatos} = resultado;

    if(sinDatos) return null;

    return(
        <Stack gap={3}>
            {detalles.length > 0 && (
                <Flex wrap="wrap" gap={2}>
                    {detalles.map((d) => (
                        <Box
                            key={d.dimension}
                            fontSize="xs"
                            bg="brand.cream"
                            borderWidth="1px"
                            borderColor="brand.purpleLight"
                            borderRadius="md"
                            px={2.5}
                            py={1}
                            color="brand.purpleSoft"
                        >
                            {d.etiqueta}:{' '}
                            <Text as="span" fontWeight="700" color="brand.purple">
                                {textoDetalle(d)}
                            </Text>
                        </Box>
                    ))}
                </Flex>
            )}

            {recomendada === null && hayFueraDeRango && (
                <Box bg="brand.yellowLight" borderRadius="lg" px={4} py={3}>
                    <Text fontSize="sm" color="brand.yellowDark">
                        💬 Las medidas quedan fuera de nuestras tallas estándar. Escríbenos por WhatsApp y te ayudamos a elegir.
                    </Text>
                </Box>
            )}

            {recomendada !== null && (
                <Flex bg="brand.mintLight" borderRadius="lg" px={4} py={3} align="center" gap={3}>
                    <Circle size="44px" bg="brand.mint" color="brand.mintDark" fontWeight="700" fontSize="md" flexShrink={0}>
                        {recomendada}
                    </Circle>
                    <Box>
                        <Text fontWeight="700" color="brand.mintDark" fontSize="sm">
                            Talla recomendada: {recomendada}
                        </Text>
                        {hayConflicto && (
                            <Text fontSize="xs" color="brand.mintDark" mt={0.5}>
                                Tu perrito da distintas tallas por medida; elegimos la mayor para que no quede apretado.
                            </Text>
                        )}
                        {hayFueraDeRango && (
                            <Text fontSize="xs" color="brand.yellowDark" mt={0.5}>
                                Ojo: alguna medida quedó fuera de rango.
                            </Text>
                        )}
                    </Box>
                </Flex>
            )}
        </Stack>
    );
}

export default CalculadoraTallas;