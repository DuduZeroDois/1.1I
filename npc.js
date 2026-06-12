// imports
import * as THREE from 'three'
// import { FBXLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/FBXLoader.js'
import { decideAction } from './ia.js'
import { CALL } from './ia.js'

let Atos = 0
let Pensando = false
let manual = false
let AST = 0
const estado = {
    action : "esperar",
    emotion: "neutro",
    timer: 0
}


export function ComandoDef(comando) {
    const parts = comando.toLowerCase().trim().split(" ")
    estado.action = parts[0]
    estado.timer = parseInt(parts[1]) || 0
    estado.emotion = parts[2] || "neutro"
    manual = true
    AST = Date.now()
    console.log("Comando definido:", estado.action, "Timer:", estado.timer, "Emotion:", estado.emotion)
}

export function NPC (scene) {
    const mesh2 = new THREE.Mesh(
        new THREE.BoxGeometry(1, 2, 1),
        new THREE.MeshStandardMaterial({ color: 0xff0000 })
    )
    mesh2.position.set(3, 1, 0)
    scene.add(mesh2)
    return mesh2
}
function FKAI(distance) {
    if (distance < 5) {
        estado.emotion = "raiva"
        return "atacar"
    }
    if (distance < 7) {
        estado.emotion = "feliz"
        return "girar"
    }
    if (distance < 2) {
        estado.emotion = "triste"
        return "fugir"
    }
    estado.emotion = "neutro"
    return "esperar"
}

export async function updateNPC(npc, player) {
    const distance = npc.position.distanceTo(player.position)
    if (!Pensando && Date.now() - Atos > 10000 && !manual) {
        Pensando = true
        try {
            const resposta = await decideAction(distance)
            estado.action = resposta.toLowerCase().trim()
            if (estado.action === "atacar") estado.emotion = "raiva"
            else if (estado.action === "girar") estado.emotion = "feliz"
            else if (estado.action === "fugir") estado.emotion = "triste"
            else estado.emotion = "neutro"
            if (estado.action === "error") throw new Error("Erro na decisão da IA")
        } catch (error) {
            console.error("Erro ao decidir ação do NPC:", error)
            estado.action = FKAI(distance)
        }
        Atos = Date.now()
        console.log(estado.action)
        Pensando = false
    }
    const elapsed = (Date.now() - AST) / 1000
    if (manual && estado.timer > 0 && elapsed >= estado.timer) {
        estado.action = "esperar"
        estado.emotion = "neutro"
        manual = false
        estado.timer = 0
        console.log("Timer expirado, voltando ao modo automático")
    }
    const Commands = {
        "atacar": () => {
            estado.emotion = "raiva"
            npc.position.lerp(player.position, 0.03)
        },
        "girar": () => {
            estado.emotion = "feliz"
            npc.rotation.y += 0.05
        },
        "esperar": () => {
            estado.emotion = "neutro"
            npc.lookAt(player.position)
        },
        "fugir": () => {
            estado.emotion = "triste"
            const direction = new THREE.Vector3().subVectors(npc.position, player.position).normalize()
            npc.position.addScaledVector(direction, 0.2)
        }
}
    if (Commands[estado.action]) Commands[estado.action]()
    if (estado.emotion === "raiva") npc.material.color.set(0xff0000)
    else if (estado.emotion === "feliz") npc.material.color.set(0x00ff00)
    else if (estado.emotion === "triste") npc.material.color.set(0x0000ff)
    else npc.material.color.set(0xff0000)
}