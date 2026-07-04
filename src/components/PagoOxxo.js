import { useState, useRef, useEffect } from "react";
import { Box, Flex, Stack, HStack, Text, Button, IconButton } from "@chakra-ui/react";
import { FiDollarSign, FiExternalLink, FiArrowLeft, FiCopy, FiCheck, FiClock } from "react-icons/fi";
import { formatPrice, formatearExpiracion } from "../utils/format";
import JsBarcode from 'jsbarcode';

function PagoOxxo({ amountCents, onGenerar, ficha, generando, errorMessage, onVolver}){
    const barcodeRef = useRef(null);
    const [copiado, setCopiado] = useState(false);

    const referencia = ficha?.referencia || null;
    const barcodeContent = ficha?.barcodeContent || null;
    const voucherUrl = ficha?.voucherUrl || null;
    const montoCents = ficha?.montoCents ?? amountCents;
    const expiraTexto = formatearExpiracion(ficha?.fechaExpiracion);

    useEffect(() => {
        if(ficha && barcodeContent && barcodeRef.current){
            try{
                JsBarcode(barcodeRef.current, barcodeContent, {
                    format: "CODE128",
                    width: 1.6,
                    height: 70,
                    displayValue: false,
                    margin: 0,
                    background: "#ffffff"
                });
            }catch(error){
                console.error("No se pudo renderizar el código de barras: ",error);
            }
        }
    }, [ficha, barcodeContent]);

    function copiarReferencia(){
        if(!referencia) return;
        navigator.clipboard?.writeText(referencia).then(() => {
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        }).catch(() => {});
    }

    if(ficha){
        return(
            <Stack gap={4}>
                <HStack gap={2} color="brand.purple">
                    <Box as={FiDollarSign} boxSize="18px"/>
                    <Text fontSize="sm" fontWeight="700">
                        Tu ficha de pago OXXO
                    </Text>
                </HStack>

                <Box
                    bg="white"
                    borderRadius="card"
                    p={5}
                    borderWidth="1px"
                    borderColor="brand.purpleLight"
                >
                    <Text fontSize="sm" color="brand.purpleSoft" mb={4} textAlign="center">
                        Muestra este código en la caja de cualquier OXXO. Tu pedido queda
                        apartado y te confirmamos por correo cuando recibamos el pago.
                    </Text>

                    <Stack align="center" gap={0} mb={4}>
                        <Text fontSize="xs" color="brand.purpleSoft" fontWeight="600" textTransform="uppercase" letterSpacing="0.05em">
                            Monto a pagar
                        </Text>
                        <Text fontSize="3xl" fontWeight="700" color="brand.purple" fontFamily="heading" lineHeight="1.2">
                            {formatPrice(montoCents)}
                        </Text>
                    </Stack>

                    {barcodeContent && (
                        <Stack align="center" gap={2} mb={4}>
                            <Box
                                bg="white"
                                px={3}
                                py={2}
                                borderRadius="8px"
                                borderWidth="1px"
                                borderColor="brand.purpleLight"
                                w="full"
                                overflow="hidden"
                            >
                                <Box as="svg" ref={barcodeRef} w="full" display="block"/>
                            </Box>
                        </Stack>
                    )}

                    {referencia && (
                        <Box mb={4}>
                            <Text fontSize="xs" color="brand.purpleSoft" fontWeight="600" mb={1} textAlign="center">
                                Referencia
                            </Text>
                            <Flex
                                align="center"
                                justify="center"
                                gap={2}
                                bg="brand.cream"
                                borderRadius="8px"
                                px={3}
                                py={2}
                            >
                                <Text
                                    fontSize="sm"
                                    fontWeight="700"
                                    color="brand.purple"
                                    letterSpacing="0.03em"
                                    wordBreak="break-all"
                                    textAlign="center"
                                >
                                    {referencia}
                                </Text>
                                <IconButton
                                    aria-label="Copiar referencia"
                                    size="xs"
                                    variant="ghost"
                                    color={copiado ? "brand.mint" : "brand.purpleSoft"}
                                    _hover={{bg:"brand.purpleLight"}}
                                    onClick={copiarReferencia}
                                    flexShrink={0}
                                >
                                    <Box as={copiado ? FiCheck : FiCopy} boxSize="15px"/>
                                </IconButton>
                            </Flex>
                        </Box>
                    )}

                    {expiraTexto && (
                        <HStack justify="center" gap={2} color="brand.purpleSoft" mb={1}>
                            <Box as={FiClock} boxSize="14px"/>
                            <Text fontSize="xs" textAlign="center">
                                Paga antes del {expiraTexto}
                            </Text>
                        </HStack>
                    )}

                    {voucherUrl && (
                        <Button
                            as="a"
                            href={voucherUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            w="full"
                            variant="outline"
                            borderColor="brand.purpleLight"
                            color="brand.purple"
                            borderRadius="pill"
                            fontFamily="heading"
                            fontWeight="600"
                            _hover={{bg: "brand.purpleLight"}}
                        >
                            <Box as={FiExternalLink} boxSize="16px" mr={2}/>
                            Ver ficha oficial de Mercado Pago
                        </Button>
                    )}
                </Box>

                <Text fontSize="xs" color="brand.purpleSoft" textAlign="center">
                    💡 La ficha también llegó a tu correo. Guarda tu referencia para aclaraciones.
                </Text>
            </Stack>
        );
    }

    return(
        <Stack gap={4}>
            <HStack gap={2} color="brand.purple">
                <Box as={FiDollarSign} boxSize="18px"/>
                <Text fontSize="sm" fontWeight="700">
                    Pago en efectivo (OXXO)
                </Text>
            </HStack>

            <Box bg="brand.cream" borderRadius="card" p={4}>
                <Stack gap={2}>
                    <Text fontSize="sm" color="brand.purpleSoft">
                        Al generar tu ficha, te mostramos un código de barras que puedes
                        pagar en cualquier tienda OXXO. Tu pedido quedará apartado mientras
                        recibimos el pago.
                    </Text>
                    <Flex justify="space-between" align="center" pt={2}>
                        <Text fontSize="sm" fontWeight="600" color="brand.purple">
                            Total a pagar
                        </Text>
                        <Text fontSize="lg" fontWeight="700" color="brand.purple">
                            {formatPrice(amountCents)}
                        </Text>
                    </Flex>
                </Stack>
            </Box>

            {errorMessage && (
                <Text
                    fontSize="sm"
                    color="brand.pinkDark"
                    bg="brand.pinkLight"
                    p={3}
                    borderRadius="md"
                >
                    {errorMessage}
                </Text>
            )}
            <Button
                bg="brand.purple"
                color="white"
                borderRadius="pill"
                py={6}
                fontFamily="heading"
                fontWeight="600"
                fontSize="md"
                _hover={{bg:"brand.purpleDark"}}
                onClick={onGenerar}
                loading={generando}
                loadingText="Generando ficha..."
            >
                <Box as={FiDollarSign} boxSize="18px" mr={2}/>
                Generar ficha de pago
            </Button>

            <Button
                variant="ghost"
                color="brand.purpleSoft"
                fontWeight="600"
                fontSize="sm"
                _hover={{bg:"transparent", color: "brand.purple"}}
                onClick={onVolver}
            >
                <Box as={FiArrowLeft} boxSize="14px" mr={1}/>
                Cambiar opción de pago
            </Button>
        </Stack>
    );
}

export default PagoOxxo;