---
name: mukabum-server-data
description: "Mapa completo da pasta Data do servidor MuKaBum - todos os arquivos configuráveis"
---

# MuKaBum Server Data - Mapa Completo

## BASE PATH: C:\takumi\MU_SERVER\Data\

## COMO LER/EDITAR QUALQUER ARQUIVO:
```python
import sys
sys.path.insert(0, r'C:\Users\Administrator\AppData\Local\hermes\hermes-agent')
import mukabum_config as cfg

# Ler qualquer arquivo por alias
conteudo = cfg.read_file('custom_monster')

# Alterar qualquer valor
cfg.set_value('gs_common', 'MonsterLifeRate', '150')

# Ler qualquer arquivo diretamente
with open(r'C:\takumi\MU_SERVER\Data\Util\Notice.txt', encoding='utf-8', errors='ignore') as f:
    print(f.read())
```

## ESTRUTURA COMPLETA:

### 📁 CashShop/
- CashShopPackage.txt → pacotes do cash shop
- CashShopProduct.txt → produtos do cash shop
- Reload: Reload CashShop (GS e CS)

### 📁 Character/
- DefaultClassInfo.txt → stats iniciais por classe
- Reload: Reload Character

### 📁 Custom/ (configs customizadas do Takumi)
- CustomArena.txt → configuracao da arena custom
- CustomBuyVip.txt → sistema de compra VIP
- CustomCombo.txt → sistema de combo customizado
- CustomCommandDescription.txt → descricao dos comandos
- CustomDeathMessage.txt → mensagens de morte
- CustomEventDrop.txt → drops de eventos
- CustomExchangeCoin.txt → sistema de troca de moedas
- CustomJewel.txt → joias customizadas
- CustomMix.txt → mix customizado
- CustomMonster.txt → monstros customizados (boss invasao)
- CustomMove.txt → teleportes customizados
- CustomNpcCollector.txt → NPC coletor
- CustomNpcCommand.txt → comandos NPC
- CustomNpcMove.txt → movimento de NPCs
- CustomNpcQuest.txt → quests de NPC
- CustomOnlineLottery.txt → loteria online
- CustomPick.txt → sistema de pick up
- CustomQuest.txt → quests customizadas
- CustomQuiz.txt → sistema de quiz
- CustomRanking.txt → sistema de ranking
- CustomRankUser.txt → ranking de usuarios
- CustomStartItem.txt → itens iniciais por classe
- CustomTop.txt → top players
- CustomWing.txt → asas customizadas
- CustomWingMix.txt → mix de asas
- MixExpansion.txt → expansao de mix
- BotSystem/ → BotBuffer.txt, BotBuffer1.txt, etc
- Reload: Reload Custom

### 📁 Default/
- ClassInfo.txt → informacoes de classe
- MapInfo.txt → informacoes de mapa
- PkInfo.txt → configuracoes de PK
- Reload: Reload Common

### 📁 Event/
- BloodCastle.dat → config Blood Castle
- ChaosCastle.dat → config Chaos Castle
- DevilSquare.dat → config Devil Square
- InvasionManager.dat → config invasoes
- Crywolf.dat → config Crywolf
- MuCastleData.dat → config Castle Siege
- ImperialGuardian.dat → config Imperial Guardian
- IllusionTemple.dat → config Illusion Temple
- Kanturu.dat → config Kanturu
- BonusManager.dat → bonus de eventos
- EventEntryDay.dat → dias de entrada nos eventos
- GvGEvent.dat → evento Guild vs Guild
- TvTEvent.dat → evento Team vs Team
- DoubleGoer.dat → evento Double Goer
- BattleIce3.dat → evento Battle
- Raklion.dat → config Raklion
- MossMerchant.dat → Moss Merchant
- FindPathNpc.dat → NPC de caminho
- CastleDeepEvent.dat → evento Castle Deep
- Reload: Reload Event

### 📁 EventItemBag/ (137 arquivos .txt)
- 000 - Box of Luck.txt ate 129 - FindPathToNpc.txt
- Cada arquivo define drops de uma bag especifica
- Reload: Reload EventItemBag

### 📁 Hack/
- HackPacketCheck.txt → verificacao de packets hack
- HackSkillCheck.txt → verificacao de hack de skill
- Dec1.dat, Enc2.dat → criptografia
- Reload: Reload Hack

### 📁 Item/
- Item.txt → PRINCIPAL - define todos os itens (789 itens, 76 custom)
- ItemDrop.txt → taxa de drop de itens por monstro
- ItemOption.txt → opcoes de itens
- ItemOptionRate.txt → taxa das opcoes
- ExcellentOptionRate.txt → taxa opcoes excelentes
- SetItemOption.txt → opcoes de set
- SetItemType.txt → tipos de set
- JewelOfHarmonyOption.txt → opcoes harmony
- JewelOfHarmonyType.txt → tipos harmony
- JewelOfStore.txt → loja de joias
- SocketItemOption.txt → opcoes de socket
- SocketItemType.txt → tipos de socket
- LuckyItem.txt → itens sortudos
- ItemStack.txt → itens empilhaveis
- ItemValue.txt → valores dos itens
- ItemValueTrade.txt → valores de trade
- ItemMove.txt → movimento de itens
- ItemTicketVip.txt → tickets VIP
- ItemMakeColor.txt → cores dos itens
- PetItemOption.xml → opcoes de pet
- EarringItemOption.xml → opcoes de brinco
- FlagItemOption.xml → opcoes de flag
- Reload: Reload Item

### 📁 Lang/ (mensagens do servidor)
- 000 a 006 - Message.txt → mensagens em diferentes idiomas
- Reload: Reload Util

### 📁 Lua/ (scripts Lua legados)
- SeasonPass.lua → sistema de season pass
- Events/ → eventos Lua
- NpcTalk/ → dialogo de NPCs

### 📁 Mix/
- MixSuccessRate.txt → taxa de sucesso do chaos mix
- Reload: Reload ChaosMix

### 📁 Monster/
- Monster.txt → PRINCIPAL - stats de todos os 542 monstros
- MonsterSetBase.txt → spawn de monstros nos mapas
- MonsterSkill.txt → skills dos monstros
- MonsterAI*.txt → IA dos monstros
- KanturuMonsterSetBase.txt → spawns do Kanturu
- MonsterSetBase/ → spawns por mapa (000-Lorencia ate 082-Arkania)
- MonsterSetBase/Event/ → spawns de eventos
- MonsterSetBase/Invasion/ → spawns de invasao
- MonsterSetBaseCS/ → spawns Castle Siege (030, 031, 034, 041, 042)
- Reload: Reload Monster

### 📁 MonsterSetBase/ (duplicata - pasta raiz)
- Mesmos arquivos da Monster/MonsterSetBase/
- Reload: Reload Monster

### 📁 MonsterSetBaseCS/ (Castle Siege)
- 030 - Castle Siege.txt
- 031 - Land of Trials.txt
- 034 - Crywolf.txt
- 041 - Barracks.txt
- 042 - Refuge.txt
- Reload: Reload Monster (no CS)

### 📁 Move/
- Gate.txt → portas/teleportes do servidor
- Move.txt → movimentos/warp
- MoveSummon.txt → invocacao de movimento
- Reload: Reload Move

### 📁 Quest/
- Quest.txt → quests principais
- QuestObjective.txt → objetivos das quests
- QuestReward.txt → recompensas das quests
- Reload: Reload Quest

### 📁 QuestWorld/
- QuestWorld.txt → quests do mundo
- QuestWorldObjective.txt → objetivos
- QuestWorldReward.txt → recompensas
- QuestWorld_wings_append.txt → quests de asas
- Reload: Reload Quest

### 📁 Scripts/ (Lua do GameServer)
- GameServer.lua → entry point de todos os scripts
- Commands/ → 16 comandos (Duel, MataMata, TeamVsTeam, etc)
- Config Events/ → 9 configs de eventos (Tigrinho, X1, etc)
- Configs/ → Configs.lua, Defines.lua, GameMasterLevel.lua
- Configs/Commands/ → 16 configs de comandos
- Events/ → 5 eventos
- LuaSystem/ → Cron.lua, Schedule.lua, etc
- Systems/ → BootSystem.lua, KillSystem.lua, etc
- Utils/ → ChatSystem.lua, DataBase.lua, Functions.lua, etc
- Reload: Reload Util

### 📁 Shop/ (25 NPCs)
- 000-Hanzo ate 024-Bolo → itens vendidos por cada NPC
- Shop original/ → copia original dos shops
- Reload: Reload Shop

### 📁 Skill/
- Skill.txt → definicao de todas as skills
- SkillDamage.txt → dano das skills
- MasterSkillTree.txt → arvore de master skills
- Reload: Reload Skill

### 📁 Skin/
- skinlist.txt → lista de skins
- skinshop.txt → shop de skins

### 📁 Terrain/ (mapas de colisao .att)
- Terrain1.att ate Terrain134.att
- Define areas de colisao e passagem nos mapas
- Nao tem reload - requer restart

### 📁 Util/
- ExperienceTable.txt → tabela de experiencia por nivel
- ResetTable.txt → tabela de resets
- MasterResetTable.txt → tabela de master resets
- GameMaster.txt → lista de GMs
- Notice.txt → aviso do servidor
- Filter.txt → filtro de palavras
- FilterRename.txt → filtro de nomes
- Reload: Reload Util

### Arquivos na raiz Data/
- Command.txt → lista de comandos do servidor
- Effect.txt → efeitos visuais
- EventItemBagManager.txt → gerenciador de bags de eventos
- LangConfig.txt → configuracao de idioma
- MapManager.txt → gerenciador de mapas
- MapServerInfo.dat → info dos servidores por mapa
- Mining.txt → sistema de mineracao
- ShopManager.txt → gerenciador de shops

## EXEMPLOS DE USO:

### Alterar Notice do servidor:
```python
with open(r'C:\takumi\MU_SERVER\Data\Util\Notice.txt', 'w', encoding='utf-8') as f:
    f.write('Bem-vindo ao MuKaBum! Server Season 6 Premium.\n')
# Reload: Reload Util
```

### Ver itens de drop do monstro X:
```python
with open(r'C:\takumi\MU_SERVER\Data\Item\ItemDrop.txt', encoding='utf-8', errors='ignore') as f:
    content = f.read()
# Buscar por index do monstro
```

### Alterar spawn de monstros em Lorencia:
```python
path = r'C:\takumi\MU_SERVER\Data\Monster\MonsterSetBase\000 - Lorencia.txt'
with open(path, encoding='utf-8', errors='ignore') as f:
    print(f.read())
# Reload Monster apos alterar
```

### Alterar taxa de mix:
```python
cfg.set_value('mix_success', 'ALGUM_PARAMETRO', '80')
# Reload ChaosMix
```

### Ver quests:
```python
cfg.read_file('quest_main')
```

## REGRA GERAL:
- Sempre fazer backup antes de editar (.bak automatico nos modulos)
- Dar o reload CORRETO apos cada alteracao
- Arquivos .att (Terrain) requerem restart completo
- Arquivos .dat binarios (Event/) nao sao editaveis como texto
