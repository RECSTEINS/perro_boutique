import { useState, useEffect, useRef } from "react";
import { Box, Container, Stack, Flex, Grid, Heading, Text, Circle } from "@chakra-ui/react";
import { FiChevronDown } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { PasosMedicion, TablaTallas } from "../components/SizeGuide";
import CalculadoraTallas from "../components/CalculadoraTallas";

const WHATSAPP_URL = '';

const GRUPOS_RAZAS = [
    {
        rango: 'XS · S',
        razas:[
            {nombre: 'Chihuahua', img: null},
            {nombre: 'Yorkshire', img: null},
            {nombre: 'Pomerania', img: null},
            {nombre: 'Maltés', img: null}
        ]
    },
    {
        rango: 'M',
        razas: [
            {nombre: 'Schnauzer mini', img: null},
            {nombre: 'Shih Tzu', img: null},
            {nombre: 'Pug', img: null},
            {nombre: 'Beagle', img: null}
        ]
    },
    {
        rango: 'L · XL',
        razas: [
            {nombre: 'Cocker', img: null},
            {nombre: 'Border Collie', img: null},
            {nombre: 'Bulldog', img: null},
            {nombre: 'Labrador',  img: null}
        ]
    }
];

const FAQS = [
    {
        q: 'Mi perro queda entre dos tallas, ¿cual elijo?',
        a: 'Siempre la más grande. Es preferible un poco holgado a que apriete el pecho o el cuello.'
    },
    {
        q: '¿Con qué mido a mi perrito?',
        a: 'Una cinta métrica de costura es lo ideal. Si no tienes, usa un cordón y luego mídelo con una regla.'
    },
    {
        q: 'Aún tengo dudas con la talla, ¿qué hago?',
        a: 'Escríbenos por WhatsApp con la raza y las medidas de tu perrito y te ayudamos a elegir.'
    }
];

function useRotacion(total, intervalo, desfase = 0){
    const [idx, setIdx] = useState(0);
    const timerRef = useRef(null);

    useEffect(() => {
        const prefiereQuiero = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if(prefiereQuiero || total <= 1) return;

        let arranque = setTimeout(() => {
            timerRef.current = setInterval(() => {
                setIdx((prev) => (prev + 1) % total);
            }, intervalo);
        }, desfase)

        return () => {
            clearTimeout(arranque);
            if(timerRef.current) clearInterval(timerRef.current);
        };
    }, [total, intervalo, desfase]);

    return idx;
}

function TarjetaRaza({grupo, desfase}){
    const idx = useRotacion(grupo.razas.length, 7000, desfase);
    const raza = grupo.razas[idx];

    return(
        <Box bg="white" borderWidth="1px" borderColor="brand.purpleLight" borderRadius="card" overflow="hidden">
            <Box h="150px" bg="brand.cream" position="relative" overflow="hidden">
                {raza.img ? (
                    <Box
                        as="img"
                        src={raza.img}
                        alt={raza.nombre}
                        w="full"
                        h="full"
                        objectFit="cover"
                        transition="opacity 0.5s ease"
                        key={raza.nombre}
                    />
                ) : (
                    <Flex
                        w="full"
                        h="full"
                        align="center"
                        justify="center"
                        color="brand.purpleSoft"
                        fontSize="sm"
                        fontWeight="600"
                        transition="opacity 0.5s ease"
                        key={raza.nombre}
                    >
                        {raza.nombre}
                    </Flex>
                )}
            </Box>
            <Box p={4}>
                <Box
                    display="inline-block"
                    bg="brand.pinkLight"
                    color="brand.pinkDark"
                    fontSize="xs"
                    fontWeight="700"
                    px={3}
                    py={1}
                    borderRadius="pill"
                    mb={2}
                >
                    {grupo.rango}
                </Box>
                <Text fontSize="md" fontWeight="700" color="brand.purple" mb={2} minH="24px" transition="opacity 0.5s ease" key={raza.nombre}>
                    {raza.nombre}
                </Text>
                <Flex gap={1.5}>
                    {grupo.razas.map((_, i) => (
                        <Box
                            key={i}
                            w="6px"
                            h="6px"
                            borderRadius="full"
                            bg={i === idx ? 'brand.purple' : 'brand.purpleLight'}
                            transition="backgrounds 0.4s ease"
                        />
                    ))}
                </Flex>
            </Box>
        </Box>
    );
}

function ItemFaq({q, a}){
    const [abierto, setAbierto] = useState(false);
    return(
        <Box borderWidth="1px" borderColor="brand.purpleLight" borderRadius="card" overflow="hidden">
            <Flex
                as="button"
                w="full"
                align="center"
                justify="space-between"
                textAlign="left"
                px={4}
                py={3}
                cursor="pointer"
                onClick={() => setAbierto((v) => !v)}
                _hover={{bg: 'brand.cream'}}
            >
                <Text fontSize="sm" fontWeight="700" color="brand.purple">
                    {q}
                </Text>
                <Box
                    as={FiChevronDown}
                    boxSize="18px"
                    color="brand.purpleSoft"
                    flexShrink={0}
                    ml={3}
                    transition="transform 0.2s ease"
                    transform={abierto ? 'rotate(180deg)' : 'rotate(0deg)'}
                />
            </Flex>
            {abierto && (
                <Box px={4} pb={3}>
                    <Text fontSize="sm" color="brand.purpleSoft" lineHeight="1.6">
                        {a}
                    </Text>
                </Box>
            )}
        </Box>
    );
}

function SeccionHeading({children}){
    return(
        <Heading fontFamily="heading" fontSize="xl" fontWeight="600" color="brand.purple">
            {children}
        </Heading>
    );
}

function TallasPage(){
    const handleWhatsapp = () => {
        window.open(WHATSAPP_URL, '_blank', 'noopener,noreferrer');
    };

    return(
        <Box bg="brand.cream" minH="100vh" py={{base: 8, md: 12}}>
            <Container maxW="4xl">
                <Stack gap={{base: 8, md: 12}}>
                    <Stack gap={2} textAlign="center">
                        <Box
                            alignSelf="center"
                            bg="brand.pinkLight"
                            color="brand.pinkDark"
                            fontSize="xs"
                            fontWeight="700"
                            px={3.5}
                            py={1}
                            borderRadius="pill"
                        >
                            ✨ guía de tallas
                        </Box>

                        <Heading fontFamily="heading" fontSize={{base: '2xl', md: '3xl'}} fontWeight="600" color="brand.purple">
                            Encuentra la talla perfecta
                        </Heading>
                        <Text color="brand.purpleSoft" maxW="md" mx="auto">
                            Mide a tu perrito una vez y compra con confianza. Menos devoluciones, más colitas felices.
                        </Text>
                    </Stack>

                    <CalculadoraTallas/>

                    <Text fontSize="xs" color="brand.purpleSoft" textAlign="center">
                        💡 Si tu perrito queda entre dos tallas, te recomendamos elegir la más grande.
                    </Text>

                    <Stack gap={4}>
                        <SeccionHeading>📏 Cómo medir a tu perro</SeccionHeading>
                        <Box bg="white" borderRadius="card" p={{base: 4, md: 6}} boxShadow="0 2px 12px rgba(107, 46, 171, 0.06)">
                            <PasosMedicion/>
                        </Box>
                    </Stack>

                    <Stack gap={4}>
                        <SeccionHeading>📐 Tabla de medidas</SeccionHeading>
                        <TablaTallas/>
                    </Stack>

                    <Stack gap={4}>
                        <Stack gap={1}>
                            <SeccionHeading>🐕 Razas de referencia</SeccionHeading>
                            <Text fontSize="sm" color="brand.purpleSoft">
                                Una guía rápida y aproximada. Siempre gana la medida real.
                            </Text>
                        </Stack>
                        <Grid templateColumns={{base: '1fr', sm: 'repeat(3, 1fr)'}} gap={4}>
                            {GRUPOS_RAZAS.map((grupo, i) => (
                                <TarjetaRaza key={grupo.rango} grupo={grupo} desfase={i * 900}/>
                            ))}
                        </Grid>
                    </Stack>

                    <Stack gap={4}>
                        <SeccionHeading>❓ Preguntas frecuentes</SeccionHeading>
                        <Stack gap={2}>
                            {FAQS.map((f) => (
                                <ItemFaq key={f.q} q={f.q} a={f.a}/>
                            ))}
                        </Stack>
                    </Stack>

                    <Box bg="brand.purpleLight" borderRadius="card" p={{base: 5, md: 6}} textAlign="center">
                        <Text fontWeight="700" fontSize="md" color="brand.purple" mb={1}>
                            ¿Todavía no estás seguro?
                        </Text>
                        <Text fontSize="sm" color="brand.purpleSoft" mb={4}>
                            Con gusto te ayudamos a elegir la talla ideal para tu peludito.
                        </Text>
                        <Flex
                            as="button"
                            display="inline-flex"
                            align="center"
                            gap={2}
                            bg="brand.purple"
                            color="white"
                            fontWeight="600"
                            fontSize="sm"
                            px={5}
                            py={2.5}
                            borderRadius="pill"
                            cursor="pointer"
                            mx="auto"
                            onClick={handleWhatsapp}
                            _hover={{bg: 'brand.purpleDark'}}
                        >
                            <Box as={FaWhatsapp} boxSize="18px"/>
                            Escríbenos por WhatsApp
                        </Flex>
                    </Box>
                </Stack>
            </Container>
        </Box>
    );
}

export default TallasPage;